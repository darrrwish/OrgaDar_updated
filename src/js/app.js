/**
 * @file app.js
 * @ts-check
 */

import { Storage } from "./utils/storage.js";
import { createStore } from "./store/store.js";
import { qs } from "./utils/dom.js";
import { formatHeaderDate } from "./utils/date.js";
import { Router } from "./components/router.js";
import { Toast } from "./components/toast.js";
import { applyI18n, t } from "./components/i18n.js";
import { setupBirth } from "./components/birth.js";
import { setupNotifications } from "./components/notifications.js";
import { setupSettings } from "./components/settings.js";
import { setupOverview } from "./components/overview.js";
import { AyahService } from "./services/ayahService.js";
import { QuoteService } from "./services/quoteService.js";
import { setupDailyContent } from "./components/dailyContent.js";
import { APP_VERSION } from "./constants.js";
import { APP_NAME, GOOGLE_DRIVE_SCOPES, GOOGLE_OAUTH_CLIENT_ID, POCKETBASE_URL } from "./config.js";
import { GoogleDriveService } from "./services/googleDriveService.js";
import { PocketBaseService } from "./services/pocketbaseService.js";

/**
 * Initialize the application.
 */
export function initApp() {
  const storage = new Storage();
  const store = createStore(storage);
  const toast = new Toast();

  // Services (optional integrations)
  const drive = new GoogleDriveService({
    clientId: GOOGLE_OAUTH_CLIENT_ID,
    appName: APP_NAME,
    scopes: GOOGLE_DRIVE_SCOPES
  });
  const pb = new PocketBaseService({ baseUrl: POCKETBASE_URL });

  // Apply theme + language early
  const { theme, language } = store.getState().settings;
  document.documentElement.classList.toggle("dark", theme === "dark");
  applyI18n(language);

  // Version UI
  const versionEl = qs("#appVersion");
  if (versionEl) versionEl.textContent = APP_VERSION;

  // Header date
  const currentDateEl = qs("#currentDate");
  const pageTitleEl = /** @type {HTMLElement|null} */ (qs("#pageTitle"));

  function updateHeaderDate() {
    const st = store.getState();
    if (currentDateEl) currentDateEl.textContent = formatHeaderDate(new Date(), st.settings.language);
  }
  updateHeaderDate();
  setInterval(updateHeaderDate, 60_000);

  // Greeting (home title)
  function greetingText() {
    const st = store.getState();
    const lang = st.settings.language;
    const hour = new Date().getHours();
    let g = "";
    if (lang === "en") {
      g = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    } else {
      g = hour < 12 ? "صباح الخير" : hour < 18 ? "مرحباً" : "مساء الخير";
    }
    const name = (st.settings.userName || "").trim();
    return name ? (lang === "en" ? `${g}, ${name}` : `${g}، ${name}`) : g;
  }

  // Router titles (excluding home)
  const titlesFor = (lang) => ({
    homePage: "",
    tasksPage: t(lang, "app_tasks"),
    taskNewPage: lang === "en" ? "New Task" : "مهمة جديدة",
    notesPage: t(lang, "app_notes"),
    noteEditorPage: lang === "en" ? "Note" : "ملاحظة",
    ideasPage: t(lang, "app_ideas"),
    pathsPage: t(lang, "app_paths"),
    pathDetailPage: lang === "en" ? "Path Details" : "تفاصيل المسار",
    notificationsPage: t(lang, "app_notifications"),
    settingsPage: t(lang, "app_settings")
  });

  // Lazy-loaded page controllers (improves first load)
  /** @type {{tasks?:any, notes?:any, ideas?:any, paths?:any}} */
  const controllers = {};

  // Router instance is created after ensurePageController, but controllers may need navigation.
  /** @type {import("./components/router.js").Router | null} */
  let router = null;

  async function ensurePageController(pageId) {
    const needsTasks = pageId === "tasksPage" || pageId === "taskNewPage";
    const needsNotes = pageId === "notesPage" || pageId === "noteEditorPage";
    const needsPaths = pageId === "pathsPage" || pageId === "pathDetailPage";

    if (needsTasks && !controllers.tasks) {
      const mod = await import("./components/tasks.js");
      controllers.tasks = new mod.TasksController({ store, toast, router });
    }
    if (needsNotes && !controllers.notes) {
      const mod = await import("./components/notes.js");
      controllers.notes = new mod.NotesController({ store, toast, router });
    }
    if (pageId === "ideasPage" && !controllers.ideas) {
      const mod = await import("./components/ideas.js");
      controllers.ideas = new mod.IdeasController({ store, toast, router });
    }
    if (needsPaths && !controllers.paths) {
      const mod = await import("./components/paths.js");
      controllers.paths = new mod.PathsController({ store, toast, router });
    }
  }

  router = new Router({
    pageTitleEl: pageTitleEl || document.body,
    navSelector: "nav button[data-page]",
    pageSelector: "main .page-content",
    titles: titlesFor(store.getState().settings.language),
    onChange: async (pageId) => {
      // Home uses greeting
      if (pageId === "homePage" && pageTitleEl) pageTitleEl.textContent = greetingText();
      // Lazy-init controllers
      await ensurePageController(pageId);

      updateHeaderButtons();
    }
  });

  // Initial header title
  if (pageTitleEl) pageTitleEl.textContent = greetingText();

  // Header buttons: settings + notifications as full pages (with back behavior)
  const settingsBtn = /** @type {HTMLButtonElement|null} */ (qs("#settingsBtn"));
  const notificationsBtn = /** @type {HTMLButtonElement|null} */ (qs("#notificationsBtn"));
  const settingsIcon = settingsBtn?.querySelector(".material-symbols-outlined");
  const notificationsIcon = notificationsBtn?.querySelector(".material-symbols-outlined");
  const badgeEl = qs("#notificationBadge");

  function updateHeaderButtons() {
    const lang = store.getState().settings.language;
    const backText = lang === "en" ? "Back" : "رجوع";

    if (router.current === "settingsPage") {
      settingsIcon && (settingsIcon.textContent = "arrow_forward");
      settingsBtn?.setAttribute("aria-label", backText);
    } else {
      settingsIcon && (settingsIcon.textContent = "settings");
      settingsBtn?.setAttribute("aria-label", lang === "en" ? "Settings" : "الإعدادات");
    }

    if (router.current === "notificationsPage") {
      notificationsIcon && (notificationsIcon.textContent = "arrow_forward");
      notificationsBtn?.setAttribute("aria-label", backText);
      // When showing back arrow, hide badge
      badgeEl?.classList.add("hidden");
    } else {
      notificationsIcon && (notificationsIcon.textContent = "notifications");
      notificationsBtn?.setAttribute("aria-label", lang === "en" ? "Notifications" : "الإشعارات");
      // badge visibility handled by notifications component
    }
  }

  /** @param {string} pageId */
  async function navigate(pageId) {
    router.go(pageId);
    await ensurePageController(pageId);
  }

  settingsBtn?.addEventListener("click", async () => {
    if (router.current === "settingsPage") {
      await navigate(router.previous || "homePage");
    } else {
      await navigate("settingsPage");
    }
  });

  notificationsBtn?.addEventListener("click", async () => {
    if (router.current === "notificationsPage") {
      await navigate(router.previous || "homePage");
    } else {
      await navigate("notificationsPage");
    }
  });

  // Jump buttons (overview cards)
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const page = /** @type {HTMLElement} */ (btn).getAttribute("data-jump");
      if (page) {
        router.go(page);
        await ensurePageController(page);
      }
    });
  });

  // View all -> go tasks
  qs("#viewAllBtn")?.addEventListener("click", async () => {
    router.go("tasksPage");
    await ensurePageController("tasksPage");
  });

  // Core components (home)
  setupOverview({ store });
  const birth = setupBirth({ store, toast });
  setupNotifications({ store, toast, router });

  // Daily content services
  const ayahService = new AyahService({ storage });
  const quoteService = new QuoteService({ storage });
  setupDailyContent({ store, ayahService, quoteService, toast });

  // Settings page (includes theme/lang + privacy/contact + Drive backup)
  setupSettings({
    store,
    storage,
    toast,
    drive,
    pb,
    onLanguageChange: (lang) => {
      router.titles = titlesFor(lang);
      updateHeaderDate();
      if (router.current === "homePage" && pageTitleEl) pageTitleEl.textContent = greetingText();
      else if (pageTitleEl) pageTitleEl.textContent = router.titles[router.current] ?? "";

      updateHeaderButtons();
    },
    onThemeChange: () => {}
  });

  // Update greeting if name changes while on home
  store.subscribe(() => {
    if (router.current === "homePage" && pageTitleEl) pageTitleEl.textContent = greetingText();
  });

  // Deep-link from system notifications
  // Example: index.html#notifications
  if (location.hash === "#notifications") {
    navigate("notificationsPage").catch(() => {});
  } else if (location.hash === "#settings") {
    navigate("settingsPage").catch(() => {});
  }

  // Initial header button state
  updateHeaderButtons();

  // Keyboard shortcuts:
  // - Alt+1..5: navigate
  // - Ctrl/Cmd+K: focus search on current page
  document.addEventListener("keydown", async (e) => {
    // Alt navigation
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const map = { "1": "homePage", "2": "tasksPage", "3": "notesPage", "4": "ideasPage", "5": "pathsPage" };
      const page = map[e.key];
      if (page) {
        e.preventDefault();
        router.go(page);
        await ensurePageController(page);
      }
    }

    // Search focus
    const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
    if (isCtrlK) {
      e.preventDefault();
      const searchMap = {
        tasksPage: "#tasksSearch",
        notesPage: "#notesSearch",
        ideasPage: "#ideasSearch",
        pathsPage: "#pathsSearch"
      };
      const selector = searchMap[router.current];
      if (!selector) return;
      const el = /** @type {HTMLInputElement|null} */ (qs(selector));
      el?.focus();
      el?.select?.();
    }
  });

  // Service Worker (offline mode)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        await navigator.serviceWorker.register("./sw.js");
      } catch {
        // ignore
      }
    });
  }

  return { store, router, toast, birth };
}
