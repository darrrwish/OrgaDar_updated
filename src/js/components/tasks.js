import { qs } from "../utils/dom.js";
import { uid } from "../utils/uid.js";
import { debounce } from "../utils/debounce.js";

/**
 * @typedef {import("../store/store.js").Task} Task
 * @typedef {import("../store/store.js").AppState} AppState
 */

const TASK_FILTERS = /** @type {const} */ (["all", "today", "priority", "completed", "overdue"]);

/** @param {string} isoDate */
function isToday(isoDate) {
  if (!isoDate) return false;
  const d = new Date(isoDate + "T00:00:00");
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

/** @param {string} isoDate */
function isTomorrow(isoDate) {
  if (!isoDate) return false;
  const d = new Date(isoDate + "T00:00:00");
  const now = new Date();
  const t = new Date(now);
  t.setDate(now.getDate() + 1);
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}

/** @param {string} isoDate */
function isOverdue(isoDate) {
  if (!isoDate) return false;
  const d = new Date(isoDate + "T00:00:00");
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return d.getTime() < today.getTime();
}

/** @param {Task} t */
function priorityRank(t) {
  switch (t.priority) {
    case "high":
      return 0;
    case "medium":
      return 1;
    case "low":
      return 2;
    default:
      return 3;
  }
}

/** @param {Task} t */
function dueLabel(t) {
  if (!t.date) return "بدون موعد";
  if (t.time) return t.time;
  return "طوال اليوم";
}

/** @param {string} iso */
function timeHHMM(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

/** @param {Task} task */
function taskRow(task) {
  const completed = task.completed;
  const priorityText = task.priority === "high" ? "عاجل" : task.priority === "medium" ? "متوسط" : "عادي";
  const priorityClass = task.priority === "high"
    ? "text-primary"
    : task.priority === "medium"
      ? "text-gray-500 dark:text-gray-400"
      : "text-gray-500 dark:text-gray-400";

  const borderClass = task.priority === "high"
    ? "border-primary"
    : "border-gray-300 dark:border-gray-500";

  if (completed) {
    const doneAt = timeHHMM(task.updatedAt);
    return `
      <div class="group relative flex items-center gap-3 rounded-2xl bg-gray-50/50 p-4 shadow-sm ring-1 ring-gray-900/5 dark:bg-[#261c16]/50 dark:ring-white/5 opacity-75">
        <button data-task-toggle="${task.id}" class="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary border-2 border-primary text-white transition-colors" aria-label="تمييز كمكتمل">
          <span class="material-symbols-outlined text-sm font-bold">check</span>
        </button>
        <div class="flex flex-1 flex-col">
          <span class="text-sm font-bold text-gray-500 line-through decoration-gray-400 dark:text-gray-400">${escapeHtml(task.title)}</span>
          <div class="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
            <span class="material-symbols-outlined text-[14px] font-variation-fill">check_circle</span>
            <span>تم الإنجاز ${doneAt || ""}</span>
          </div>
        </div>
      </div>
    `;
  }

  const overdue = task.date && isOverdue(task.date);
  const dot = task.priority === "high" ? `<span class="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(240,153,92,0.6)]"></span>` : "";

  return `
    <div class="group relative flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition-all hover:shadow-md ring-1 ring-gray-900/5 dark:bg-surface-dark dark:ring-white/5">
      <button data-task-toggle="${task.id}" class="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 ${borderClass} transition-colors hover:bg-primary/10" aria-label="تبديل حالة المهمة"></button>
      <div class="flex flex-1 flex-col">
        <span class="text-sm font-bold text-gray-900 dark:text-white">${escapeHtml(task.title)}</span>
        <div class="flex items-center gap-2 text-xs ${overdue ? "text-primary" : "text-gray-500 dark:text-gray-400"} mt-0.5">
          <span class="material-symbols-outlined text-[14px]">schedule</span>
          <span>${escapeHtml(dueLabel(task))}</span>
          <span class="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
          <span class="font-medium ${priorityClass}">${priorityText}${overdue ? " • متأخرة" : ""}</span>
        </div>
      </div>
      ${dot}
    </div>
  `;
}

/**
 * Basic HTML escape.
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

export class TasksController {
  /**
   * @param {{store:any, toast:any, router?: any}} deps
   */
  constructor({ store, toast, router }) {
    this.store = store;
    this.toast = toast;
    this.router = router;

    this.filter = "all";
    this.query = "";

    // List page
    this.tasksList = /** @type {HTMLDivElement|null} */ (qs("#tasksList"));
    this.tasksEmpty = /** @type {HTMLDivElement|null} */ (qs("#tasksEmpty"));
    this.search = /** @type {HTMLInputElement|null} */ (qs("#tasksSearch"));
    this.progressText = /** @type {HTMLSpanElement|null} */ (qs("#tasksTodayProgressText"));
    this.progressBar = /** @type {HTMLDivElement|null} */ (qs("#tasksTodayProgressBar"));
    this.openTaskNewBtn = /** @type {HTMLButtonElement|null} */ (qs("#openTaskNewBtn"));

    // Filter chips
    this.filterBtns = Array.from(document.querySelectorAll("[data-task-filter]"));

    // New task page
    this.taskTitle = /** @type {HTMLInputElement|null} */ (qs("#taskTitle"));
    this.taskDesc = /** @type {HTMLTextAreaElement|null} */ (qs("#taskDesc"));
    this.taskDueEnabled = /** @type {HTMLInputElement|null} */ (qs("#taskDueEnabled"));
    this.taskDate = /** @type {HTMLInputElement|null} */ (qs("#taskDate"));
    this.taskTime = /** @type {HTMLInputElement|null} */ (qs("#taskTime"));
    this.addTaskBtn = /** @type {HTMLButtonElement|null} */ (qs("#addTaskBtn"));
    this.cancelTaskBtn = /** @type {HTMLButtonElement|null} */ (qs("#cancelTaskBtn"));

    // Events
    this.openTaskNewBtn?.addEventListener("click", () => {
      this.router?.go?.("taskNewPage");
      setTimeout(() => this.taskTitle?.focus(), 50);
    });

    this.cancelTaskBtn?.addEventListener("click", () => {
      this.resetForm();
      this.router?.go?.("tasksPage");
    });

    this.addTaskBtn?.addEventListener("click", () => this.addTask());

    this.taskDueEnabled?.addEventListener("change", () => this.applyDueEnabledUI());

    this.filterBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const f = b.getAttribute("data-task-filter") || "all";
        if (!TASK_FILTERS.includes(/** @type {any} */ (f))) return;
        this.filter = /** @type {any} */ (f);
        this.updateFilterChips();
        this.render();
      });
    });

    const onSearch = debounce(() => {
      this.query = (this.search?.value || "").trim().toLowerCase();
      this.render();
    }, 200);
    this.search?.addEventListener("input", onSearch);

    this.tasksList?.addEventListener("click", (ev) => {
      const t = /** @type {HTMLElement} */ (ev.target);
      const btn = t.closest("[data-task-toggle]");
      if (!btn) return;
      const id = btn.getAttribute("data-task-toggle");
      if (!id) return;
      this.store.dispatch({ type: "TASK_TOGGLE", payload: id });
    });

    this.unsubscribe = this.store.subscribe(() => this.render());

    // Defaults
    if (this.taskDate && !this.taskDate.value) {
      this.taskDate.value = new Date().toISOString().slice(0, 10);
    }

    this.applyDueEnabledUI();
    this.updateFilterChips();
    this.render();
  }

  destroy() {
    this.unsubscribe?.();
  }

  /** @returns {string} */
  selectedPriority() {
    const el = /** @type {HTMLInputElement|null} */ (document.querySelector("input[name='taskPriority']:checked"));
    const v = el?.value || "medium";
    return v === "high" || v === "low" || v === "medium" ? v : "medium";
  }

  applyDueEnabledUI() {
    const enabled = Boolean(this.taskDueEnabled?.checked);
    const dateWrap = qs("#taskDateWrap");
    const timeWrap = qs("#taskTimeWrap");
    dateWrap?.classList.toggle("opacity-50", !enabled);
    timeWrap?.classList.toggle("opacity-50", !enabled);
    this.taskDate?.toggleAttribute("disabled", !enabled);
    this.taskTime?.toggleAttribute("disabled", !enabled);
  }

  resetForm() {
    if (this.taskTitle) this.taskTitle.value = "";
    if (this.taskDesc) this.taskDesc.value = "";
    if (this.taskDueEnabled) this.taskDueEnabled.checked = true;
    if (this.taskDate) this.taskDate.value = new Date().toISOString().slice(0, 10);
    if (this.taskTime) this.taskTime.value = "";
    const def = /** @type {HTMLInputElement|null} */ (document.querySelector("input[name='taskPriority'][value='medium']"));
    if (def) def.checked = true;
    this.applyDueEnabledUI();
  }

  addTask() {
    const title = (this.taskTitle?.value || "").trim();
    const description = (this.taskDesc?.value || "").trim();
    const dueEnabled = Boolean(this.taskDueEnabled?.checked);

    if (!title) {
      this.toast?.show?.("اكتب عنوان المهمة");
      this.taskTitle?.focus();
      return;
    }

    let date = "";
    let time = "";
    if (dueEnabled) {
      date = (this.taskDate?.value || "").trim();
      time = (this.taskTime?.value || "").trim();
      if (!date) {
        this.toast?.show?.("اختر التاريخ");
        this.taskDate?.focus();
        return;
      }
    }

    const now = new Date().toISOString();

    /** @type {Task} */
    const task = {
      id: uid("t"),
      title,
      description,
      date,
      time,
      priority: /** @type {any} */ (this.selectedPriority()),
      completed: false,
      createdAt: now,
      updatedAt: now,
    };

    this.store.dispatch({ type: "TASK_ADD", payload: task });
    this.toast?.show?.("تمت إضافة المهمة");
    this.resetForm();
    this.router?.go?.("tasksPage");
  }

  updateFilterChips() {
    this.filterBtns.forEach((b) => {
      const f = b.getAttribute("data-task-filter") || "";
      const active = f === this.filter;
      b.classList.toggle("bg-primary", active);
      b.classList.toggle("text-white", active);
      b.classList.toggle("ring-primary", active);
      // Inactive style
      b.classList.toggle("bg-white", !active);
      b.classList.toggle("dark:bg-surface-dark", !active);
      b.classList.toggle("text-gray-600", !active);
      b.classList.toggle("dark:text-[#c8a992]", !active);
    });
  }

  /** @param {AppState} st */
  selectTasks(st) {
    let list = [...st.tasks];

    if (this.query) {
      list = list.filter((t) =>
        t.title.toLowerCase().includes(this.query) || (t.description || "").toLowerCase().includes(this.query)
      );
    }

    switch (this.filter) {
      case "today":
        list = list.filter((t) => isToday(t.date));
        break;
      case "completed":
        list = list.filter((t) => t.completed);
        break;
      case "overdue":
        list = list.filter((t) => !t.completed && isOverdue(t.date));
        break;
      case "priority":
        list.sort((a, b) => priorityRank(a) - priorityRank(b) || a.date.localeCompare(b.date));
        break;
      case "all":
      default:
        // Sort: due date first, then priority
        list.sort((a, b) => {
          const ad = a.date || "9999-12-31";
          const bd = b.date || "9999-12-31";
          return ad.localeCompare(bd) || priorityRank(a) - priorityRank(b);
        });
        break;
    }

    return list;
  }

  render() {
    const st = /** @type {AppState} */ (this.store.getState());

    // Progress for today
    const todayTasks = st.tasks.filter((t) => isToday(t.date));
    const doneToday = todayTasks.filter((t) => t.completed).length;
    const totalToday = todayTasks.length;
    if (this.progressText) this.progressText.textContent = `${doneToday}/${totalToday || 0}`;
    if (this.progressBar) {
      const pct = totalToday ? Math.round((doneToday / totalToday) * 100) : 0;
      this.progressBar.style.width = `${pct}%`;
    }

    const list = this.selectTasks(st);
    if (!this.tasksList) return;

    if (list.length === 0) {
      this.tasksList.innerHTML = "";
      this.tasksEmpty?.classList.remove("hidden");
      return;
    }
    this.tasksEmpty?.classList.add("hidden");

    // Grouping
    const groups = {
      today: /** @type {Task[]} */ ([]),
      tomorrow: /** @type {Task[]} */ ([]),
      upcoming: /** @type {Task[]} */ ([]),
    };

    for (const t of list) {
      if (isToday(t.date)) groups.today.push(t);
      else if (isTomorrow(t.date)) groups.tomorrow.push(t);
      else groups.upcoming.push(t);
    }

    const groupOrder = [
      { key: "today", title: "اليوم", icon: "calendar_today" },
      { key: "tomorrow", title: "غداً", icon: "event" },
      { key: "upcoming", title: "قادم", icon: "update" },
    ];

    let html = "";
    for (const g of groupOrder) {
      const arr = groups[/** @type {keyof typeof groups} */ (g.key)];
      if (!arr || arr.length === 0) continue;
      html += `
        <div>
          <h2 class="mb-3 text-sm font-bold text-gray-500 dark:text-[#c8a992]/80 flex items-center gap-2">
            <span class="material-symbols-outlined text-base">${g.icon}</span>
            ${g.title}
          </h2>
          <div class="flex flex-col gap-3">
            ${arr.map(taskRow).join("")}
          </div>
        </div>
      `;
    }

    this.tasksList.innerHTML = html;
  }
}
