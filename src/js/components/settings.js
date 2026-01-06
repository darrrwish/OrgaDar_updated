/**
 * @file settings.js
 * @ts-check
 */

import { Modal } from "./modals.js";
import { qs } from "../utils/dom.js";
import { debounce } from "../utils/debounce.js";
import { STORAGE_KEYS, LEGACY_KEYS, DEFAULT_SETTINGS } from "../constants.js";
import { confirmDialog } from "./confirm.js";
import { applyI18n, t } from "./i18n.js";
import { deepseekTest } from "../services/deepseekService.js";
import { uid } from "../utils/uid.js";

/**
 * Settings page controller (full page).
 * Includes:
 * - Theme, language, name
 * - Notifications permission
 * - Export/import/clear
 * - Privacy policy modal
 * - Contact developer modal (reports/suggestions/feature requests)
 * - Google Drive backup/restore (optional)
 *
 * @param {{
 *  store: import("../store/store.js").Store,
 *  storage: import("../utils/storage.js").Storage,
 *  toast: import("./toast.js").Toast,
 *  drive?: import("../services/googleDriveService.js").GoogleDriveService,
 *  pb?: import("../services/pocketbaseService.js").PocketBaseService,
 *  onLanguageChange?: (lang:"ar"|"en") => void,
 *  onThemeChange?: (theme:"dark"|"light") => void
 * }} deps
 */
export function setupSettings(deps) {
  const { store, storage, toast, drive, pb, onLanguageChange, onThemeChange } = deps;

  const pageEl = qs("#settingsPage");
  if (!pageEl) return;

  // Theme
  const lightBtn = qs("#lightModeBtn");
  const darkBtn = qs("#darkModeBtn");

  // Profile
  const userNameInput = /** @type {HTMLInputElement|null} */ (qs("#userName"));
  const langSelect = /** @type {HTMLSelectElement|null} */ (qs("#languageSelect"));
  const autoUpdate = /** @type {HTMLInputElement|null} */ (qs("#autoUpdate"));
  const notificationsEnabled = /** @type {HTMLInputElement|null} */ (qs("#notificationsEnabled"));

  // AI (DeepSeek)
  const deepseekApiKey = /** @type {HTMLInputElement|null} */ (qs("#deepseekApiKey"));
  const deepseekBaseUrl = /** @type {HTMLInputElement|null} */ (qs("#deepseekBaseUrl"));
  const deepseekModel = /** @type {HTMLInputElement|null} */ (qs("#deepseekModel"));
  const testDeepseekBtn = qs("#testDeepseekBtn");

  // System notifications permission
  const requestPermissionBtn = qs("#requestPermissionBtn");
  const permissionStatusEl = qs("#permissionStatus");

  // Data
  const exportBtn = qs("#exportDataBtn");
  const importBtn = qs("#importDataBtn");
  const importInput = /** @type {HTMLInputElement|null} */ (qs("#importFileInput"));
  const clearBtn = qs("#clearAllDataBtn");

  // Privacy modal
  const privacyBtn = qs("#privacyPolicyBtn");
  const privacyModalEl = /** @type {HTMLElement|null} */ (qs("#privacyModal"));
  const privacyCloseBtn = qs("#privacyCloseBtn");
  const privacyOkBtn = qs("#privacyOkBtn");
  const privacyModal = privacyModalEl ? new Modal(privacyModalEl, { initialFocus: "#privacyOkBtn" }) : null;

  privacyBtn?.addEventListener("click", () => privacyModal?.open());
  privacyCloseBtn?.addEventListener("click", () => privacyModal?.close());
  privacyOkBtn?.addEventListener("click", () => privacyModal?.close());

  // Contact modal
  const contactBtn = qs("#contactDeveloperBtn");
  const contactModalEl = /** @type {HTMLElement|null} */ (qs("#contactModal"));
  const contactCloseBtn = qs("#contactCloseBtn");
  const contactCancelBtn = qs("#contactCancelBtn");
  const contactSendBtn = qs("#contactSendBtn");
  const contactType = /** @type {HTMLSelectElement|null} */ (qs("#contactType"));
  const contactSubject = /** @type {HTMLInputElement|null} */ (qs("#contactSubject"));
  const contactMessage = /** @type {HTMLTextAreaElement|null} */ (qs("#contactMessage"));
  const contactInfo = /** @type {HTMLInputElement|null} */ (qs("#contactInfo"));
  const contactModal = contactModalEl ? new Modal(contactModalEl, { initialFocus: "#contactSubject" }) : null;

  function openContactModal() {
    if (contactType) contactType.value = "bug";
    if (contactSubject) contactSubject.value = "";
    if (contactMessage) contactMessage.value = "";
    if (contactInfo) contactInfo.value = "";
    contactModal?.open();
  }

  contactBtn?.addEventListener("click", openContactModal);
  contactCloseBtn?.addEventListener("click", () => contactModal?.close());
  contactCancelBtn?.addEventListener("click", () => contactModal?.close());

  contactSendBtn?.addEventListener("click", async () => {
    const lang = store.getState().settings.language;
    const type = /** @type {"bug"|"tip"|"feature"} */ (contactType?.value || "bug");
    const subject = (contactSubject?.value || "").trim();
    const message = (contactMessage?.value || "").trim();
    const contact = (contactInfo?.value || "").trim();

    if (!subject || !message || !contact) {
      toast.show(lang === "en" ? "Please fill all fields" : "من فضلك املأ جميع الحقول", "error");
      return;
    }

    // Always add an in-app notification
    const now = new Date().toISOString();
    store.dispatch({
      type: "NOTIFICATION_ADD",
      payload: {
        id: uid("no"),
        title: lang === "en" ? "Message received" : "تم استلام رسالتك",
        message: lang === "en" ? "Thanks! We will get back to you." : "شكراً! سنراجع رسالتك قريباً.",
        icon: "mail",
        read: false,
        createdAt: now
      }
    });

    try {
      if (pb) {
        await pb.createFeedback({
          type,
          subject,
          message,
          contact,
          meta: {
            ua: navigator.userAgent,
            lang,
            createdAt: new Date().toISOString()
          }
        });
      }
      toast.show(lang === "en" ? "Sent successfully" : "تم الإرسال بنجاح", "success");
      contactModal?.close();
    } catch (err) {
      // If PB fails, still keep local notification and show error
      toast.show(lang === "en" ? "Saved locally (server unavailable)" : "تم الحفظ محلياً (تعذر الاتصال بالخادم)", "info");
      contactModal?.close();
      // eslint-disable-next-line no-console
      console.warn(err);
    }
  });

  // Theme handlers
  lightBtn?.addEventListener("click", () => setTheme("light"));
  darkBtn?.addEventListener("click", () => setTheme("dark"));

  /** @param {"dark"|"light"} theme */
  function setTheme(theme) {
    store.dispatch({ type: "SETTINGS_UPDATE", payload: { theme } });
    applyTheme(theme);
    onThemeChange?.(theme);
  }

  /** @param {"dark"|"light"} theme */
  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);

    // Button UI
    if (lightBtn && darkBtn) {
      if (isDark) {
        darkBtn.classList.add("bg-primary/10", "border-primary");
        lightBtn.classList.remove("bg-primary/10", "border-primary");
      } else {
        lightBtn.classList.add("bg-primary/10", "border-primary");
        darkBtn.classList.remove("bg-primary/10", "border-primary");
      }
    }
  }

  // Name (debounced)
  const saveName = debounce(() => {
    const name = userNameInput?.value?.trim() || "";
    store.dispatch({ type: "SETTINGS_UPDATE", payload: { userName: name || DEFAULT_SETTINGS.userName } });
  }, 300);
  userNameInput?.addEventListener("input", saveName);

  // Language
  langSelect?.addEventListener("change", () => {
    const lang = langSelect.value === "en" ? "en" : "ar";
    store.dispatch({ type: "SETTINGS_UPDATE", payload: { language: lang } });
    applyI18n(lang);
    onLanguageChange?.(lang);
  });

  // Toggles
  autoUpdate?.addEventListener("change", () => {
    store.dispatch({ type: "SETTINGS_UPDATE", payload: { autoRefresh: Boolean(autoUpdate.checked) } });
  });

  notificationsEnabled?.addEventListener("change", async () => {
    const enabled = Boolean(notificationsEnabled.checked);
    store.dispatch({ type: "SETTINGS_UPDATE", payload: { notifications: enabled } });

    // Ask for browser permission when enabling
    if (enabled) {
      await requestSystemNotificationPermission();
    }
  });

  // DeepSeek AI settings (debounced)
  const saveDeepSeek = debounce(() => {
    store.dispatch({
      type: "SETTINGS_UPDATE",
      payload: {
        deepseekApiKey: (deepseekApiKey?.value || "").trim(),
        deepseekBaseUrl: (deepseekBaseUrl?.value || DEFAULT_SETTINGS.deepseekBaseUrl || "").trim(),
        deepseekModel: (deepseekModel?.value || DEFAULT_SETTINGS.deepseekModel || "").trim()
      }
    });
  }, 350);

  deepseekApiKey?.addEventListener("input", saveDeepSeek);
  deepseekBaseUrl?.addEventListener("input", saveDeepSeek);
  deepseekModel?.addEventListener("input", saveDeepSeek);

  testDeepseekBtn?.addEventListener("click", async () => {
    const lang = store.getState().settings.language;
    const apiKey = (deepseekApiKey?.value || "").trim();
    const baseUrl = (deepseekBaseUrl?.value || DEFAULT_SETTINGS.deepseekBaseUrl || "").trim();
    const model = (deepseekModel?.value || DEFAULT_SETTINGS.deepseekModel || "").trim();

    if (!apiKey) {
      toast.show(lang === "en" ? "Add your DeepSeek API Key first" : "أضف DeepSeek API Key أولاً", "info");
      return;
    }

    try {
      toast.show(lang === "en" ? "Testing..." : "جاري الاختبار...", "info");
      const reply = await deepseekTest({ apiKey, baseUrl, model });
      toast.show(lang === "en" ? `OK: ${reply}` : `تم الاتصال: ${reply}`, "success");
    } catch (err) {
      // @ts-ignore
      const details = err?.details ? `\n${String(err.details).slice(0, 200)}` : "";
      toast.show(
        lang === "en" ? `Test failed${details}` : `فشل الاختبار${details}`,
        "error"
      );
    }
  });

  requestPermissionBtn?.addEventListener("click", async () => {
    await requestSystemNotificationPermission(true);
  });

  /**
   * @param {boolean} [forceShowPrompt]
   */
  async function requestSystemNotificationPermission(forceShowPrompt = false) {
    const lang = store.getState().settings.language;
    if (!("Notification" in window)) {
      toast.show(lang === "en" ? "Notifications are not supported" : "الإشعارات غير مدعومة في هذا المتصفح", "error");
      return;
    }
    if (Notification.permission === "granted") {
      renderPermissionStatus();
      return;
    }

    if (Notification.permission === "denied") {
      renderPermissionStatus();
      toast.show(
        lang === "en" ? "Permission denied. Enable it from browser settings." : "تم رفض الإذن. فعّله من إعدادات المتصفح.",
        "info"
      );
      return;
    }

    // default
    if (forceShowPrompt || Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
      renderPermissionStatus();
    }
  }

  function renderPermissionStatus() {
    const lang = store.getState().settings.language;
    if (!permissionStatusEl) return;
    if (!("Notification" in window)) {
      permissionStatusEl.textContent = lang === "en" ? "Not supported" : "غير مدعوم";
      return;
    }
    const p = Notification.permission;
    if (p === "granted") permissionStatusEl.textContent = lang === "en" ? "Enabled" : "مفعّلة";
    else if (p === "denied") permissionStatusEl.textContent = lang === "en" ? "Blocked" : "محجوبة";
    else permissionStatusEl.textContent = lang === "en" ? "Not requested" : "لم يتم طلب الإذن";
  }

  // Export
  exportBtn?.addEventListener("click", () => {
    const lang = store.getState().settings.language;
    const data = store.getState();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orgadar-backup-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.show(t(lang, "exported"), "success");
  });

  // Import
  importBtn?.addEventListener("click", () => importInput?.click());
  importInput?.addEventListener("change", async () => {
    const lang = store.getState().settings.language;
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      store.dispatch({ type: "IMPORT_STATE", payload: json });

      // Apply theme/lang immediately
      const st = store.getState();
      applyTheme(st.settings.theme);
      applyI18n(st.settings.language);
      onLanguageChange?.(st.settings.language);
      onThemeChange?.(st.settings.theme);

      toast.show(t(lang, "imported"), "success");
    } catch {
      toast.show(t(lang, "invalid"), "error");
    } finally {
      if (importInput) importInput.value = "";
    }
  });

  // Clear all app data
  clearBtn?.addEventListener("click", async () => {
    const lang = store.getState().settings.language;
    const ok = await confirmDialog({
      title: t(lang, "confirm_delete_title"),
      message: t(lang, "confirm_delete_msg"),
      confirmText: t(lang, "confirm"),
      cancelText: t(lang, "cancel")
    });
    if (!ok) return;

    // Remove only our keys + legacy keys (for a full reset)
    Object.values(STORAGE_KEYS).forEach((k) => storage.remove(k));
    storage.remove("pd_ayah_cache_v2");
    storage.remove("pd_ayah_cache_date_v2");
    storage.remove("pd_quote_cache_v2");

    Object.values(LEGACY_KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore
      }
    });

    store.dispatch({
      type: "IMPORT_STATE",
      payload: {
        settings: DEFAULT_SETTINGS,
        user: { birthDate: null },
        tasks: [],
        notes: [],
        ideas: [],
        paths: [],
        notifications: []
      }
    });

    applyTheme(DEFAULT_SETTINGS.theme);
    applyI18n(DEFAULT_SETTINGS.language);
    onLanguageChange?.(DEFAULT_SETTINGS.language);
    onThemeChange?.(DEFAULT_SETTINGS.theme);

    toast.show(t(lang, "cleared"), "success");
  });

  // Google Drive backup/restore (optional)
  const googleConnectBtn = qs("#googleConnectBtn");
  const googleDisconnectBtn = qs("#googleDisconnectBtn");
  const googleBackupBtn = qs("#googleBackupBtn");
  const googleRestoreBtn = qs("#googleRestoreBtn");
  const googleStatusEl = qs("#googleDriveStatus");
  const googleHelpEl = qs("#googleDriveHelpText");

  function setDriveButtons({ connected }) {
    googleConnectBtn?.classList.toggle("hidden", Boolean(connected));
    googleDisconnectBtn?.classList.toggle("hidden", !connected);

    googleBackupBtn && (googleBackupBtn.disabled = !connected);
    googleRestoreBtn && (googleRestoreBtn.disabled = !connected);

    googleBackupBtn?.classList.toggle("opacity-60", !connected);
    googleRestoreBtn?.classList.toggle("opacity-60", !connected);
  }

  function renderDriveStatus() {
    if (!drive) {
      if (googleStatusEl) googleStatusEl.textContent = "—";
      if (googleHelpEl) googleHelpEl.textContent = "(لم يتم تهيئة خدمة Google Drive)";
      setDriveButtons({ connected: false });
      return;
    }

    const lang = store.getState().settings.language;
    const configured = drive.isConfigured();
    const available = drive.isAvailable();
    const connected = drive.isConnected();

    if (!configured) {
      if (googleStatusEl) googleStatusEl.textContent = lang === "en" ? "Not configured" : "غير مُهيّأ";
      if (googleHelpEl)
        googleHelpEl.textContent = lang === "en" ? "Add GOOGLE_OAUTH_CLIENT_ID in src/js/config.js" : "أضف GOOGLE_OAUTH_CLIENT_ID داخل src/js/config.js";
      setDriveButtons({ connected: false });
      return;
    }

    if (!available) {
      if (googleStatusEl) googleStatusEl.textContent = lang === "en" ? "Unavailable" : "غير متاح";
      if (googleHelpEl)
        googleHelpEl.textContent = lang === "en" ? "GIS script not loaded (check internet)" : "تعذر تحميل Google Identity Services (تأكد من الاتصال بالإنترنت)";
      setDriveButtons({ connected: false });
      return;
    }

    if (googleHelpEl) googleHelpEl.textContent = "";

    if (googleStatusEl) {
      googleStatusEl.textContent = connected ? (lang === "en" ? "Connected" : "متصل") : (lang === "en" ? "Not connected" : "غير متصل");
    }

    setDriveButtons({ connected });
  }

  googleConnectBtn?.addEventListener("click", async () => {
    if (!drive) return;
    const lang = store.getState().settings.language;
    try {
      await drive.connect({ prompt: "consent" });
      toast.show(lang === "en" ? "Connected to Google" : "تم الاتصال بـ Google", "success");
      renderDriveStatus();
    } catch {
      toast.show(lang === "en" ? "Could not connect" : "تعذر الاتصال", "error");
      renderDriveStatus();
    }
  });

  googleDisconnectBtn?.addEventListener("click", () => {
    if (!drive) return;
    drive.disconnect();
    renderDriveStatus();
  });

  googleBackupBtn?.addEventListener("click", async () => {
    if (!drive) return;
    const lang = store.getState().settings.language;
    try {
      // If not connected (token expired), request silently if possible
      if (!drive.isConnected()) {
        await drive.connect({ prompt: "" });
      }
      const result = await drive.backupJson(store.getState());
      store.dispatch({ type: "SETTINGS_UPDATE", payload: { driveLastBackupAt: new Date().toISOString() } });
      toast.show(lang === "en" ? "Backup uploaded" : "تم رفع النسخة الاحتياطية", "success");
      // eslint-disable-next-line no-console
      console.log("Drive backup:", result);
      renderDriveStatus();
    } catch {
      toast.show(lang === "en" ? "Backup failed" : "فشل النسخ الاحتياطي", "error");
      renderDriveStatus();
    }
  });

  googleRestoreBtn?.addEventListener("click", async () => {
    if (!drive) return;
    const lang = store.getState().settings.language;
    const ok = await confirmDialog({
      title: lang === "en" ? "Restore backup?" : "استعادة النسخة الاحتياطية؟",
      message:
        lang === "en"
          ? "This will replace your current data in the app."
          : "سيتم استبدال بيانات التطبيق الحالية بالنسخة الاحتياطية.",
      confirmText: t(lang, "confirm"),
      cancelText: t(lang, "cancel")
    });
    if (!ok) return;

    try {
      if (!drive.isConnected()) {
        await drive.connect({ prompt: "" });
      }

      const json = await drive.restoreJson();
      store.dispatch({ type: "IMPORT_STATE", payload: json });

      // Apply theme/lang immediately
      const st = store.getState();
      applyTheme(st.settings.theme);
      applyI18n(st.settings.language);
      onLanguageChange?.(st.settings.language);
      onThemeChange?.(st.settings.theme);

      toast.show(lang === "en" ? "Restored successfully" : "تمت الاستعادة بنجاح", "success");
      renderDriveStatus();
    } catch {
      toast.show(lang === "en" ? "Restore failed" : "فشل الاستعادة", "error");
      renderDriveStatus();
    }
  });

  // Initial UI sync
  const syncUI = () => {
    const st = store.getState();
    applyTheme(st.settings.theme);
    if (userNameInput) userNameInput.value = st.settings.userName ?? "";
    if (langSelect) langSelect.value = st.settings.language ?? "ar";
    if (autoUpdate) autoUpdate.checked = Boolean(st.settings.autoRefresh);
    if (notificationsEnabled) notificationsEnabled.checked = Boolean(st.settings.notifications);

    if (deepseekApiKey) deepseekApiKey.value = st.settings.deepseekApiKey ?? "";
    if (deepseekBaseUrl) deepseekBaseUrl.value = st.settings.deepseekBaseUrl ?? DEFAULT_SETTINGS.deepseekBaseUrl;
    if (deepseekModel) deepseekModel.value = st.settings.deepseekModel ?? DEFAULT_SETTINGS.deepseekModel;

    renderPermissionStatus();
    renderDriveStatus();
  };

  syncUI();
  store.subscribe(syncUI);

  return { syncUI };
}
