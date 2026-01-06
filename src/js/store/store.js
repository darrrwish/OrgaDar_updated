/**
 * @file store.js
 * @ts-check
 */

import { DEFAULT_SETTINGS, SEED, STORAGE_KEYS, LEGACY_KEYS, APP_VERSION } from "../constants.js";
import { Storage } from "../utils/storage.js";
import { uid } from "../utils/uid.js";
import { clamp, isISODate, isNonEmptyString, isPathStatus, isPriority } from "../utils/validation.js";

/**
 * @typedef {"low"|"medium"|"high"} Priority
 * @typedef {"active"|"paused"|"completed"} PathStatus
 * @typedef {"new"|"in_progress"|"postponed"|"done"} IdeaStatus
 *
 * @typedef {{
 *  id:string,
 *  title:string,
 *  description:string,
 *  date:string,
 *  time:string,
 *  priority:Priority,
 *  completed:boolean,
 *  createdAt:string,
 *  updatedAt:string
 * }} Task
 *
 * @typedef {{id:string,title:string,content:string,category:string,createdAt:string,updatedAt:string}} Note
 *
 * @typedef {{id:string,title:string,description:string,status:IdeaStatus,createdAt:string,updatedAt:string}} Idea
 *
 * @typedef {{id:string,title:string,description:string,done:boolean,resourceUrl?:string,note?:string}} PathStep
 * @typedef {{id:string,name:string,description:string,startDate:string,endDate:string,progress:number,status:PathStatus,favorite:boolean,steps:PathStep[],createdAt:string,updatedAt:string}} Path
 *
 * @typedef {{id:string,title:string,message:string,read:boolean,icon:string,createdAt:string}} AppNotification
 *
 * @typedef {{
 *  settings: typeof DEFAULT_SETTINGS,
 *  user: {birthDate: string | null},
 *  tasks: Task[],
 *  notes: Note[],
 *  ideas: Idea[],
 *  paths: Path[],
 *  notifications: AppNotification[],
 *  meta: {version:string, migratedFromLegacy:boolean, seeded:boolean, updatedAt:string}
 * }} AppState
 */

/**
 * @typedef {{
 *  type: string,
 *  payload?: any
 * }} Action
 */

export class Store {
  /**
   * @param {AppState} initialState
   * @param {(state:AppState, action:Action)=>AppState} reducer
   * @param {{storage:Storage}} deps
   */
  constructor(initialState, reducer, deps) {
    this.state = initialState;
    this.reducer = reducer;
    this.storage = deps.storage;
    /** @type {Set<(s:AppState)=>void>} */
    this.listeners = new Set();
  }

  /** @returns {AppState} */
  getState() {
    return this.state;
  }

  /**
   * @param {Action} action
   */
  dispatch(action) {
    const next = this.reducer(this.state, action);
    this.state = next;
    this.persist(next);
    for (const l of this.listeners) l(next);
  }

  /**
   * @param {(s:AppState)=>void} listener
   * @returns {() => void}
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Persist state slices (debounced).
   * @param {AppState} state
   */
  persist(state) {
    this.storage.setJSON(STORAGE_KEYS.settings, state.settings, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.user, state.user, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.tasks, state.tasks, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.notes, state.notes, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.ideas, state.ideas, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.paths, state.paths, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.notifications, state.notifications, { debounceMs: 150 });
    this.storage.setJSON(STORAGE_KEYS.meta, state.meta, { debounceMs: 150 });
  }
}

/**
 * Create and initialize the store (including migration & seeding).
 * @param {Storage} storage
 * @returns {Store}
 */
export function createStore(storage) {
  const emptyMeta = /** @type {AppState["meta"]} */ ({
    version: APP_VERSION,
    migratedFromLegacy: false,
    seeded: false,
    updatedAt: new Date().toISOString()
  });

  const meta = storage.getJSON(STORAGE_KEYS.meta, emptyMeta);

  let settings = storage.getJSON(STORAGE_KEYS.settings, { ...DEFAULT_SETTINGS });
  let user = storage.getJSON(STORAGE_KEYS.user, { birthDate: null });
  let tasks = storage.getJSON(STORAGE_KEYS.tasks, []);
  let notes = storage.getJSON(STORAGE_KEYS.notes, []);
  let ideas = storage.getJSON(STORAGE_KEYS.ideas, []);
  let paths = storage.getJSON(STORAGE_KEYS.paths, []);
  let notifications = storage.getJSON(STORAGE_KEYS.notifications, []);

  // ---- Migration from legacy keys (one-time) ----
  const alreadyInitialized = Boolean(storage.get(STORAGE_KEYS.meta));
  if (!alreadyInitialized) {
    const hasLegacy =
      Boolean(localStorage.getItem(LEGACY_KEYS.settings)) ||
      Boolean(localStorage.getItem(LEGACY_KEYS.tasks)) ||
      Boolean(localStorage.getItem(LEGACY_KEYS.notes)) ||
      Boolean(localStorage.getItem(LEGACY_KEYS.ideas)) ||
      Boolean(localStorage.getItem(LEGACY_KEYS.paths)) ||
      Boolean(localStorage.getItem(LEGACY_KEYS.notifications)) ||
      Boolean(localStorage.getItem(LEGACY_KEYS.birthDate));

    if (hasLegacy) {
      const legacySettings = safeJSONParse(localStorage.getItem(LEGACY_KEYS.settings), null);
      if (legacySettings && typeof legacySettings === "object") {
        settings = {
          ...DEFAULT_SETTINGS,
          theme: legacySettings.theme === "light" ? "light" : "dark",
          notifications: Boolean(legacySettings.notifications ?? true),
          autoRefresh: Boolean(legacySettings.autoRefresh ?? true),
          userName: String(legacySettings.userName ?? DEFAULT_SETTINGS.userName),
          language: DEFAULT_SETTINGS.language
        };
      }

      const legacyBirth = localStorage.getItem(LEGACY_KEYS.birthDate);
      user = { birthDate: legacyBirth && isISODate(legacyBirth) ? legacyBirth : null };

      tasks = normalizeTasks(safeJSONParse(localStorage.getItem(LEGACY_KEYS.tasks), SEED.tasks));
      notes = normalizeNotes(safeJSONParse(localStorage.getItem(LEGACY_KEYS.notes), SEED.notes));
      ideas = normalizeIdeas(safeJSONParse(localStorage.getItem(LEGACY_KEYS.ideas), SEED.ideas));
      paths = normalizePaths(safeJSONParse(localStorage.getItem(LEGACY_KEYS.paths), SEED.paths));
      notifications = normalizeNotifications(safeJSONParse(localStorage.getItem(LEGACY_KEYS.notifications), SEED.notifications));

      meta.migratedFromLegacy = true;
      meta.seeded = false;
      meta.updatedAt = new Date().toISOString();
    } else {
      // ---- Seed sample data on first run ----
      tasks = SEED.tasks;
      notes = SEED.notes;
      ideas = SEED.ideas;
      paths = SEED.paths;
      notifications = SEED.notifications;
      meta.seeded = true;
      meta.updatedAt = new Date().toISOString();
    }
  }

  // Normalize in case stored data is corrupted
  tasks = normalizeTasks(tasks);
  notes = normalizeNotes(notes);
  ideas = normalizeIdeas(ideas);
  paths = normalizePaths(paths);
  notifications = normalizeNotifications(notifications);

  /** @type {AppState} */
  const initial = {
    settings: { ...DEFAULT_SETTINGS, ...settings },
    user: { birthDate: user?.birthDate ?? null },
    tasks,
    notes,
    ideas,
    paths,
    notifications,
    meta: { ...emptyMeta, ...meta, version: APP_VERSION, updatedAt: new Date().toISOString() }
  };

  const store = new Store(initial, rootReducer, { storage });

  // Ensure persistence of initial state
  store.persist(initial);

  return store;
}

/**
 * Root reducer
 * @param {AppState} state
 * @param {Action} action
 * @returns {AppState}
 */
function rootReducer(state, action) {
  switch (action.type) {
    case "SETTINGS_UPDATE": {
      const next = { ...state.settings, ...(action.payload ?? {}) };
      return { ...state, settings: next, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "USER_UPDATE": {
      const next = { ...state.user, ...(action.payload ?? {}) };
      return { ...state, user: next, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    // ---- Tasks ----
    case "TASK_ADD": {
      const t = /** @type {Task} */ (action.payload);
      return { ...state, tasks: [t, ...state.tasks], meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "TASK_TOGGLE": {
      const id = String(action.payload);
      const tasks = state.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed, updatedAt: new Date().toISOString() } : t));
      return { ...state, tasks, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "TASK_DELETE": {
      const id = String(action.payload);
      const tasks = state.tasks.filter((t) => t.id !== id);
      return { ...state, tasks, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    // ---- Notes ----
    case "NOTE_ADD": {
      const n = /** @type {Note} */ (action.payload);
      return { ...state, notes: [n, ...state.notes], meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "NOTE_UPDATE": {
      const n = /** @type {Note} */ (action.payload);
      const notes = state.notes.map((x) => (x.id === n.id ? { ...x, ...n, updatedAt: new Date().toISOString() } : x));
      return { ...state, notes, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "NOTE_DELETE": {
      const id = String(action.payload);
      const notes = state.notes.filter((n) => n.id !== id);
      return { ...state, notes, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    // ---- Ideas ----
    case "IDEA_ADD": {
      const i = /** @type {Idea} */ (action.payload);
      return { ...state, ideas: [i, ...state.ideas], meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "IDEA_UPDATE": {
      const i = /** @type {Idea} */ (action.payload);
      const ideas = state.ideas.map((x) => (x.id === i.id ? { ...x, ...i, updatedAt: new Date().toISOString() } : x));
      return { ...state, ideas, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "IDEA_DELETE": {
      const id = String(action.payload);
      const ideas = state.ideas.filter((i) => i.id !== id);
      return { ...state, ideas, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    // ---- Paths ----
    case "PATH_ADD": {
      const p = /** @type {Path} */ (action.payload);
      return { ...state, paths: [p, ...state.paths], meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_UPDATE": {
      const p = /** @type {Path} */ (action.payload);
      const paths = state.paths.map((x) => {
        if (x.id !== p.id) return x;
        const next = { ...x, ...p, updatedAt: new Date().toISOString() };
        if (Array.isArray(next.steps) && next.steps.length > 0) {
          const done = next.steps.filter((s) => s.done).length;
          next.progress = Math.round((done / next.steps.length) * 100);
        } else {
          next.progress = clamp(Number(p.progress ?? x.progress), 0, 100);
        }
        return next;
      });
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_TOGGLE_FAVORITE": {
      const id = String(action.payload);
      const paths = state.paths.map((p) => (p.id === id ? { ...p, favorite: !p.favorite, updatedAt: new Date().toISOString() } : p));
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_STEP_ADD": {
      const { pathId, step } = /** @type {{pathId:string, step:PathStep}} */ (action.payload || {});
      const paths = state.paths.map((p) => {
        if (p.id !== pathId) return p;
        const steps = [...(p.steps || []), step];
        const done = steps.filter((s) => s.done).length;
        const progress = steps.length > 0 ? Math.round((done / steps.length) * 100) : p.progress;
        return { ...p, steps, progress, updatedAt: new Date().toISOString() };
      });
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_STEP_UPDATE": {
      const { pathId, step } = /** @type {{pathId:string, step:PathStep}} */ (action.payload || {});
      const paths = state.paths.map((p) => {
        if (p.id !== pathId) return p;
        const steps = (p.steps || []).map((s) => (s.id === step.id ? { ...s, ...step } : s));
        const done = steps.filter((s) => s.done).length;
        const progress = steps.length > 0 ? Math.round((done / steps.length) * 100) : p.progress;
        return { ...p, steps, progress, updatedAt: new Date().toISOString() };
      });
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_STEP_TOGGLE": {
      const { pathId, stepId } = /** @type {{pathId:string, stepId:string}} */ (action.payload || {});
      const paths = state.paths.map((p) => {
        if (p.id !== pathId) return p;
        const steps = (p.steps || []).map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
        const done = steps.filter((s) => s.done).length;
        const progress = steps.length > 0 ? Math.round((done / steps.length) * 100) : p.progress;
        return { ...p, steps, progress, updatedAt: new Date().toISOString() };
      });
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_STEP_DELETE": {
      const { pathId, stepId } = /** @type {{pathId:string, stepId:string}} */ (action.payload || {});
      const paths = state.paths.map((p) => {
        if (p.id !== pathId) return p;
        const steps = (p.steps || []).filter((s) => s.id !== stepId);
        const done = steps.filter((s) => s.done).length;
        const progress = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0;
        return { ...p, steps, progress, updatedAt: new Date().toISOString() };
      });
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "PATH_DELETE": {
      const id = String(action.payload);
      const paths = state.paths.filter((p) => p.id !== id);
      return { ...state, paths, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    // ---- Notifications ----
    case "NOTIFICATION_ADD": {
      const n = /** @type {AppNotification} */ (action.payload);
      return { ...state, notifications: [n, ...state.notifications], meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "NOTIFICATION_MARK_READ": {
      const id = String(action.payload);
      const notifications = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      return { ...state, notifications, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    case "NOTIFICATIONS_CLEAR": {
      return { ...state, notifications: [], meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    case "NOTIFICATIONS_MARK_ALL_READ": {
      const notifications = state.notifications.map((n) => ({ ...n, read: true }));
      return { ...state, notifications, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }

    case "IMPORT_STATE": {
      const imported = /** @type {Partial<AppState>} */ (action.payload ?? {});
      const next = {
        ...state,
        settings: { ...DEFAULT_SETTINGS, ...(imported.settings ?? {}) },
        user: { birthDate: imported.user?.birthDate ?? null },
        tasks: normalizeTasks(imported.tasks ?? []),
        notes: normalizeNotes(imported.notes ?? []),
        ideas: normalizeIdeas(imported.ideas ?? []),
        paths: normalizePaths(imported.paths ?? []),
        notifications: normalizeNotifications(imported.notifications ?? []),
        meta: { ...state.meta, updatedAt: new Date().toISOString() }
      };
      return next;
    }

    default:
      return state;
  }
}

/**
 * @template T
 * @param {string|null} raw
 * @param {T} fallback
 * @returns {T}
 */
function safeJSONParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    // @ts-ignore
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * @param {any} input
 * @returns {Task[]}
 */
function normalizeTasks(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((x) => {
      const id = isNonEmptyString(x?.id) ? x.id : uid("t");
      const title = isNonEmptyString(x?.title) ? x.title : "";
      const description = isNonEmptyString(x?.description) ? x.description : "";
      const date = isISODate(x?.date) ? x.date : new Date().toISOString().split("T")[0];
      const time = isNonEmptyString(x?.time) ? x.time : "";
      const priority = isPriority(x?.priority) ? x.priority : "medium";
      const completed = Boolean(x?.completed);
      const createdAt = isNonEmptyString(x?.createdAt) ? x.createdAt : new Date().toISOString();
      const updatedAt = isNonEmptyString(x?.updatedAt) ? x.updatedAt : createdAt;
      return { id, title, description, date, time, priority, completed, createdAt, updatedAt };
    })
    .filter((t) => t.title.trim().length > 0);
}

/**
 * @param {any} input
 * @returns {Note[]}
 */
function normalizeNotes(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((x) => {
      const id = isNonEmptyString(x?.id) ? x.id : uid("n");
      const title = isNonEmptyString(x?.title) ? x.title : "";
      const content = isNonEmptyString(x?.content) ? x.content : "";
      const category = isNonEmptyString(x?.category) ? x.category : "general";
      const createdAt = isNonEmptyString(x?.createdAt) ? x.createdAt : new Date().toISOString();
      const updatedAt = isNonEmptyString(x?.updatedAt) ? x.updatedAt : createdAt;
      return { id, title, content, category, createdAt, updatedAt };
    })
    .filter((n) => n.title.trim().length > 0 || n.content.trim().length > 0);
}

/**
 * @param {any} input
 * @returns {Idea[]}
 */
function normalizeIdeas(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((x) => {
      const id = isNonEmptyString(x?.id) ? x.id : uid("i");
      const title = isNonEmptyString(x?.title) ? x.title : "";
      const description = isNonEmptyString(x?.description) ? x.description : "";
      const createdAt = isNonEmptyString(x?.createdAt) ? x.createdAt : new Date().toISOString();
      const updatedAt = isNonEmptyString(x?.updatedAt) ? x.updatedAt : createdAt;
      const status = (x?.status === "new" || x?.status === "in_progress" || x?.status === "postponed" || x?.status === "done")
        ? x.status
        : "new";
      return { id, title, description, status, createdAt, updatedAt };
    })
    .filter((i) => i.title.trim().length > 0);
}

/**
 * @param {any} input
 * @returns {PathStep[]}
 */
function normalizePathSteps(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((x) => {
      const id = isNonEmptyString(x?.id) ? x.id : uid("ps");
      const title = isNonEmptyString(x?.title) ? x.title : "";
      const description = isNonEmptyString(x?.description) ? x.description : "";
      const done = Boolean(x?.done);
      const resourceUrl = isNonEmptyString(x?.resourceUrl) ? x.resourceUrl : undefined;
      const note = isNonEmptyString(x?.note) ? x.note : undefined;
      return { id, title, description, done, resourceUrl, note };
    })
    .filter((s) => s.title.trim().length > 0 || s.description.trim().length > 0);
}

/**
 * @param {any} input
 * @returns {Path[]}
 */
function normalizePaths(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((x) => {
      const id = isNonEmptyString(x?.id) ? x.id : uid("p");
      const name = isNonEmptyString(x?.name) ? x.name : "";
      const description = isNonEmptyString(x?.description) ? x.description : "";
      const startDate = isISODate(x?.startDate) ? x.startDate : new Date().toISOString().split("T")[0];
      const endDate = isISODate(x?.endDate) ? x.endDate : startDate;
      const steps = normalizePathSteps(x?.steps);
      const favorite = Boolean(x?.favorite);

      // If steps exist, compute progress from them; otherwise use saved progress.
      const computed = steps.length > 0 ? Math.round((steps.filter((s) => s.done).length / steps.length) * 100) : null;
      const progress = computed !== null ? computed : clamp(Number(x?.progress ?? 0), 0, 100);
      const status = isPathStatus(x?.status) ? x.status : "active";
      const createdAt = isNonEmptyString(x?.createdAt) ? x.createdAt : new Date().toISOString();
      const updatedAt = isNonEmptyString(x?.updatedAt) ? x.updatedAt : createdAt;
      return { id, name, description, startDate, endDate, progress, status, favorite, steps, createdAt, updatedAt };
    })
    .filter((p) => p.name.trim().length > 0);
}

/**
 * @param {any} input
 * @returns {AppNotification[]}
 */
function normalizeNotifications(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((x) => {
      const id = isNonEmptyString(x?.id) ? x.id : uid("no");
      const title = isNonEmptyString(x?.title) ? x.title : "";
      const message = isNonEmptyString(x?.message) ? x.message : (isNonEmptyString(x?.body) ? x.body : "");
      const icon = isNonEmptyString(x?.icon) ? x.icon : "notifications";
      const read = Boolean(x?.read);
      const createdAt = isNonEmptyString(x?.createdAt)
        ? x.createdAt
        : (isNonEmptyString(x?.time) ? x.time : new Date().toISOString());
      return { id, title, message, icon, read, createdAt };
    })
    .filter((n) => n.title.trim().length > 0 || n.message.trim().length > 0);
}
