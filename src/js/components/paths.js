import { qs } from "../utils/dom.js";
import { uid } from "../utils/uid.js";
import { debounce } from "../utils/debounce.js";
import { formatRelativeTime } from "../utils/date.js";
import { confirmDialog } from "./confirm.js";

/**
 * @typedef {import("../store/store.js").Path} Path
 * @typedef {import("../store/store.js").PathStep} PathStep
 * @typedef {import("../store/store.js").AppState} AppState
 */

const PATH_FILTERS = /** @type {const} */ (["all", "active", "completed", "favorite"]);

/**
 * Paths controller:
 * - List page with search + filters
 * - Create modal
 * - Detail page with steps
 */
export class PathsController {
  /**
   * @param {{store:any, toast:(m:string)=>void, router?:any}} deps
   */
  constructor({ store, toast, router }) {
    this.store = store;
    this.toast = toast;
    this.router = router;

    // List
    this.openNewPathBtn = qs("#openNewPathBtn");
    this.pathsSearch = /** @type {HTMLInputElement|null} */ (qs("#pathsSearch"));
    this.pathsList = qs("#pathsList");
    this.pathsEmpty = qs("#pathsEmpty");

    // Create modal
    this.pathCreateModal = qs("#pathCreateModal");
    this.closePathCreateModalBtn = qs("#closePathCreateModalBtn");
    this.resetPathBtn = qs("#resetPathBtn");
    this.savePathBtn = qs("#savePathBtn");
    this.pathName = /** @type {HTMLInputElement|null} */ (qs("#pathName"));
    this.pathDescription = /** @type {HTMLTextAreaElement|null} */ (qs("#pathDescription"));
    this.pathStartDate = /** @type {HTMLInputElement|null} */ (qs("#pathStartDate"));
    this.pathEndDate = /** @type {HTMLInputElement|null} */ (qs("#pathEndDate"));
    this.pathProgress = /** @type {HTMLInputElement|null} */ (qs("#pathProgress"));
    this.pathProgressValue = qs("#pathProgressValue");
    this.pathStatus = /** @type {HTMLSelectElement|null} */ (qs("#pathStatus"));

    // Detail
    this.pathDetailBackBtn = qs("#pathDetailBackBtn");
    this.pathDetailDeleteBtn = qs("#pathDetailDeleteBtn");
    this.pathDetailTitle = qs("#pathDetailTitle");
    this.pathDetailDescription = qs("#pathDetailDescription");
    this.pathDetailStatusBadge = qs("#pathDetailStatusBadge");
    this.pathDetailProgressPct = qs("#pathDetailProgressPct");
    this.pathDetailProgressBar = qs("#pathDetailProgressBar");
    this.pathDetailStart = qs("#pathDetailStart");
    this.pathDetailEnd = qs("#pathDetailEnd");
    this.pathDetailCompletedSteps = qs("#pathDetailCompletedSteps");
    this.pathDetailTotalSteps = qs("#pathDetailTotalSteps");
    this.addPathStepBtn = qs("#addPathStepBtn");
    this.pathStepsList = qs("#pathStepsList");
    this.pathStepsEmpty = qs("#pathStepsEmpty");

    // Step modal
    this.pathStepModal = qs("#pathStepModal");
    this.closePathStepModalBtn = qs("#closePathStepModalBtn");
    this.saveStepBtn = qs("#saveStepBtn");
    this.stepTitle = /** @type {HTMLInputElement|null} */ (qs("#stepTitle"));
    this.stepDescription = /** @type {HTMLTextAreaElement|null} */ (qs("#stepDescription"));
    this.stepResourceUrl = /** @type {HTMLInputElement|null} */ (qs("#stepResourceUrl"));

    /** @type {"all"|"active"|"completed"|"favorite"} */
    this.filter = "all";
    /** @type {string} */
    this.searchQuery = "";
    /** @type {string|null} */
    this.currentPathId = null;

    // Events
    this.openNewPathBtn?.addEventListener("click", () => this.openCreateModal());
    this.closePathCreateModalBtn?.addEventListener("click", () => this.closeCreateModal());
    this.resetPathBtn?.addEventListener("click", () => this.closeCreateModal());
    this.savePathBtn?.addEventListener("click", () => this.addPath());

    this.pathProgress?.addEventListener("input", () => this.updateProgressLabel());

    this.pathsSearch?.addEventListener(
      "input",
      debounce(() => {
        this.searchQuery = (this.pathsSearch?.value ?? "").trim();
        this.renderList();
      }, 150)
    );

    document.querySelectorAll("[data-path-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.getAttribute("data-path-filter");
        if (f && PATH_FILTERS.includes(/** @type {any} */ (f))) {
          this.filter = /** @type {any} */ (f);
          this.updateFilterChips();
          this.renderList();
        }
      });
    });

    this.pathsList?.addEventListener("click", (e) => {
      const target = /** @type {HTMLElement} */ (e.target);
      const openBtn = target.closest("[data-path-open]");
      const favBtn = target.closest("[data-path-fav]");
      const delBtn = target.closest("[data-path-delete]");

      if (openBtn) {
        const id = openBtn.getAttribute("data-path-open");
        if (id) this.openPathDetail(id);
        return;
      }
      if (favBtn) {
        const id = favBtn.getAttribute("data-path-fav");
        if (id) {
          this.store.dispatch({ type: "PATH_TOGGLE_FAVORITE", payload: id });
          this.toast("تم تحديث المفضلة");
        }
        return;
      }
      if (delBtn) {
        const id = delBtn.getAttribute("data-path-delete");
        if (id) this.deletePath(id);
      }
    });

    // Detail actions
    this.pathDetailBackBtn?.addEventListener("click", () => {
      this.currentPathId = null;
      this.router?.go?.("pathsPage");
    });
    this.pathDetailDeleteBtn?.addEventListener("click", () => {
      if (!this.currentPathId) return;
      this.deletePath(this.currentPathId, true);
    });
    this.addPathStepBtn?.addEventListener("click", () => this.openStepModal());

    this.pathStepsList?.addEventListener("click", (e) => {
      const target = /** @type {HTMLElement} */ (e.target);
      const toggleBtn = target.closest("[data-step-toggle]");
      const deleteBtn = target.closest("[data-step-delete]");
      if (!this.currentPathId) return;

      if (toggleBtn) {
        const stepId = toggleBtn.getAttribute("data-step-toggle");
        if (stepId) this.store.dispatch({ type: "PATH_STEP_TOGGLE", payload: { pathId: this.currentPathId, stepId } });
        return;
      }
      if (deleteBtn) {
        const stepId = deleteBtn.getAttribute("data-step-delete");
        if (stepId) this.store.dispatch({ type: "PATH_STEP_DELETE", payload: { pathId: this.currentPathId, stepId } });
      }
    });

    this.closePathStepModalBtn?.addEventListener("click", () => this.closeStepModal());
    this.saveStepBtn?.addEventListener("click", () => this.addStep());

    // Store subscription
    this.unsubscribe = this.store.subscribe(() => {
      this.renderList();
      this.renderDetail();
    });

    this.updateProgressLabel();
    this.updateFilterChips();
    this.renderList();
  }

  destroy() {
    this.unsubscribe?.();
  }

  /** @returns {AppState} */
  state() {
    return this.store.getState();
  }

  openCreateModal() {
    if (!this.pathCreateModal) return;
    this.pathCreateModal.classList.remove("hidden");
    this.pathName?.focus();
  }

  closeCreateModal() {
    if (!this.pathCreateModal) return;
    this.pathCreateModal.classList.add("hidden");
    this.resetCreateForm();
  }

  resetCreateForm() {
    if (this.pathName) this.pathName.value = "";
    if (this.pathDescription) this.pathDescription.value = "";
    if (this.pathStartDate) this.pathStartDate.value = "";
    if (this.pathEndDate) this.pathEndDate.value = "";
    if (this.pathProgress) this.pathProgress.value = "0";
    if (this.pathStatus) this.pathStatus.value = "active";
    this.updateProgressLabel();
  }

  updateProgressLabel() {
    if (!this.pathProgressValue || !this.pathProgress) return;
    this.pathProgressValue.textContent = `${Number(this.pathProgress.value || 0)}%`;
  }

  addPath() {
    const name = (this.pathName?.value ?? "").trim();
    if (!name) {
      this.toast("اكتب اسم المسار أولاً");
      this.pathName?.focus();
      return;
    }
    const description = (this.pathDescription?.value ?? "").trim();
    const startDate = (this.pathStartDate?.value ?? "").trim();
    const endDate = (this.pathEndDate?.value ?? "").trim();
    const progress = Math.min(100, Math.max(0, Number(this.pathProgress?.value ?? 0)));
    const status = /** @type {any} */ ((this.pathStatus?.value ?? "active").trim());

    const now = new Date().toISOString();
    /** @type {Path} */
    const p = {
      id: uid("p"),
      name,
      description,
      startDate,
      endDate,
      progress,
      status,
      favorite: false,
      steps: [],
      createdAt: now,
      updatedAt: now
    };

    this.store.dispatch({ type: "PATH_ADD", payload: p });
    this.toast("تم إنشاء المسار");
    this.closeCreateModal();
  }

  /**
   * @param {string} id
   */
  openPathDetail(id) {
    this.currentPathId = id;
    this.router?.go?.("pathDetailPage");
    this.renderDetail();
  }

  /**
   * @param {string} id
   * @param {boolean} [fromDetail]
   */
  async deletePath(id, fromDetail = false) {
    const st = this.state();
    const p = st.paths.find((x) => x.id === id);
    const ok = await confirmDialog({
      title: "حذف المسار",
      message: `هل تريد حذف المسار "${p?.name ?? ""}"؟`,
      confirmText: "حذف",
      cancelText: "إلغاء"
    });
    if (!ok) return;
    this.store.dispatch({ type: "PATH_DELETE", payload: id });
    this.toast("تم الحذف");
    if (fromDetail) {
      this.currentPathId = null;
      this.router?.go?.("pathsPage");
    }
  }

  updateFilterChips() {
    document.querySelectorAll("[data-path-filter]").forEach((btn) => {
      const f = btn.getAttribute("data-path-filter");
      const active = f === this.filter;
      btn.classList.toggle("bg-primary", active);
      btn.classList.toggle("text-white", active);
      btn.classList.toggle("bg-white", !active);
      btn.classList.toggle("dark:bg-surface-dark", !active);
      btn.classList.toggle("text-gray-600", !active);
      btn.classList.toggle("dark:text-[#c8a992]", !active);
    });
  }

  /**
   * @returns {Path[]}
   */
  selectPaths() {
    const st = this.state();
    let list = st.paths.slice();

    // Filter
    if (this.filter === "active") {
      list = list.filter((p) => p.status !== "completed");
    } else if (this.filter === "completed") {
      list = list.filter((p) => p.status === "completed");
    } else if (this.filter === "favorite") {
      list = list.filter((p) => Boolean(p.favorite));
    }

    // Search
    const q = this.searchQuery.toLowerCase();
    if (q) {
      list = list.filter((p) => (p.name + " " + (p.description ?? "")).toLowerCase().includes(q));
    }

    // Sort by updatedAt desc
    list.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    return list;
  }

  renderList() {
    if (!this.pathsList) return;
    const paths = this.selectPaths();

    if (!paths.length) {
      this.pathsList.innerHTML = "";
      this.pathsEmpty?.classList.remove("hidden");
      return;
    }
    this.pathsEmpty?.classList.add("hidden");

    this.pathsList.innerHTML = paths.map((p) => this.renderPathCard(p)).join("");
  }

  /**
   * @param {Path} p
   */
  renderPathCard(p) {
    const statusLabel = this.statusLabel(p.status);
    const statusPill = `<span class="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">${statusLabel}</span>`;
    const updated = p.updatedAt || p.createdAt;
    const last = updated ? formatRelativeTime(updated, this.state().settings.language) : "";
    const favIcon = p.favorite ? "star" : "star_outline";
    const progress = Math.round(Number(p.progress || 0));

    return `
      <div class="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm transition-all hover:shadow-md ring-1 ring-gray-900/5 dark:bg-surface-dark dark:ring-white/5">
        <div class="mb-4 flex items-start justify-between">
          <div class="flex items-center gap-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-primary/15">
              <span class="material-symbols-outlined">route</span>
            </div>
            <div>
              <h3 class="text-base font-bold text-gray-900 dark:text-white">${this.escape(p.name)}</h3>
              <p class="text-xs font-medium text-gray-500 dark:text-gray-400 line-clamp-1">${this.escape(p.description || "")}</p>
            </div>
          </div>
          <div class="flex items-center gap-1">
            <button data-path-fav="${p.id}" class="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-primary dark:hover:bg-white/5 dark:hover:text-primary" title="مفضلة">
              <span class="material-symbols-outlined text-xl">${favIcon}</span>
            </button>
            <button data-path-delete="${p.id}" class="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-300" title="حذف">
              <span class="material-symbols-outlined text-xl">delete</span>
            </button>
          </div>
        </div>

        <div class="mb-2 flex items-end justify-between">
          <div class="flex items-center gap-1">
            <span class="text-2xl font-bold text-gray-900 dark:text-white">${progress}%</span>
          </div>
          ${statusPill}
        </div>

        <div class="relative h-2.5 w-full rounded-full bg-gray-100 dark:bg-[#473324]">
          <div class="absolute right-0 top-0 h-full rounded-full bg-primary transition-all duration-500" style="width: ${progress}%"></div>
        </div>

        <div class="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-white/5">
          <span class="text-[10px] font-medium text-gray-400">${last}</span>
          <button data-path-open="${p.id}" class="text-xs font-bold text-primary hover:text-primary/80">متابعة</button>
        </div>
      </div>
    `;
  }

  statusLabel(status) {
    switch (status) {
      case "completed":
        return "مكتمل";
      case "paused":
        return "متوقف";
      case "active":
      default:
        return "قيد التنفيذ";
    }
  }

  escape(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  // ---------------------- Detail ----------------------

  renderDetail() {
    if (!this.currentPathId) return;
    const st = this.state();
    const p = st.paths.find((x) => x.id === this.currentPathId);
    if (!p) return;

    if (this.pathDetailTitle) this.pathDetailTitle.textContent = p.name;
    if (this.pathDetailDescription) this.pathDetailDescription.textContent = p.description || "";

    const statusText = this.statusLabel(p.status);
    if (this.pathDetailStatusBadge) {
      this.pathDetailStatusBadge.innerHTML = `<span class="material-symbols-outlined text-[14px]">route</span>${statusText}`;
    }

    const progress = Math.round(Number(p.progress || 0));
    if (this.pathDetailProgressPct) this.pathDetailProgressPct.textContent = `${progress}%`;
    if (this.pathDetailProgressBar) this.pathDetailProgressBar.style.width = `${progress}%`;

    if (this.pathDetailStart) this.pathDetailStart.textContent = `البداية: ${p.startDate || "—"}`;
    if (this.pathDetailEnd) this.pathDetailEnd.textContent = `الموعد النهائي: ${p.endDate || "—"}`;

    const steps = Array.isArray(p.steps) ? p.steps : [];
    const doneCount = steps.filter((s) => s.done).length;
    if (this.pathDetailCompletedSteps) this.pathDetailCompletedSteps.textContent = String(doneCount);
    if (this.pathDetailTotalSteps) this.pathDetailTotalSteps.textContent = String(steps.length);

    // Steps list
    if (!this.pathStepsList) return;
    if (!steps.length) {
      this.pathStepsList.innerHTML = "";
      this.pathStepsEmpty?.classList.remove("hidden");
      return;
    }
    this.pathStepsEmpty?.classList.add("hidden");
    this.pathStepsList.innerHTML = steps.map((s) => this.renderStepRow(s)).join("");
  }

  /**
   * @param {PathStep} s
   */
  renderStepRow(s) {
    const checked = Boolean(s.done);
    const checkBtn = checked
      ? `<button data-step-toggle="${s.id}" class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors">
           <span class="material-symbols-outlined text-sm font-bold">check</span>
         </button>`
      : `<button data-step-toggle="${s.id}" class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-gray-200 dark:border-gray-600 bg-transparent transition-colors hover:border-primary"></button>`;

    const titleClass = checked ? "line-through decoration-gray-400 dark:decoration-gray-500 opacity-70" : "";
    const desc = s.description ? `<p class="mt-1 text-xs text-gray-500 dark:text-[#c8a992]">${this.escape(s.description)}</p>` : "";
    const resource = s.resourceUrl
      ? `<a href="${this.escape(s.resourceUrl)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1 rounded-lg bg-gray-50 dark:bg-[#3d2c22] px-2 py-1 text-[10px] font-medium text-gray-600 dark:text-[#c8a992] mt-3">
           <span class="material-symbols-outlined text-[14px]">link</span>
           المصدر
         </a>`
      : "";

    return `
      <div class="group flex items-start gap-3 rounded-2xl bg-white dark:bg-surface-dark p-4 shadow-sm ring-1 ring-gray-900/5 dark:ring-white/5">
        ${checkBtn}
        <div class="flex-1">
          <div class="flex items-start justify-between gap-2">
            <h4 class="text-sm font-bold text-gray-900 dark:text-white ${titleClass}">${this.escape(s.title)}</h4>
            <button data-step-delete="${s.id}" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" title="حذف">
              <span class="material-symbols-outlined text-xl">delete</span>
            </button>
          </div>
          ${desc}
          ${resource}
        </div>
      </div>
    `;
  }

  // ---------------------- Steps ----------------------

  openStepModal() {
    if (!this.currentPathId) {
      this.toast("افتح مساراً أولاً");
      return;
    }
    if (!this.pathStepModal) return;
    this.pathStepModal.classList.remove("hidden");
    this.stepTitle?.focus();
  }

  closeStepModal() {
    if (!this.pathStepModal) return;
    this.pathStepModal.classList.add("hidden");
    if (this.stepTitle) this.stepTitle.value = "";
    if (this.stepDescription) this.stepDescription.value = "";
    if (this.stepResourceUrl) this.stepResourceUrl.value = "";
  }

  addStep() {
    if (!this.currentPathId) return;
    const title = (this.stepTitle?.value ?? "").trim();
    if (!title) {
      this.toast("اكتب عنوان الخطوة أولاً");
      this.stepTitle?.focus();
      return;
    }
    /** @type {PathStep} */
    const step = {
      id: uid("st"),
      title,
      description: (this.stepDescription?.value ?? "").trim(),
      done: false,
      resourceUrl: (this.stepResourceUrl?.value ?? "").trim() || ""
    };

    this.store.dispatch({ type: "PATH_STEP_ADD", payload: { pathId: this.currentPathId, step } });
    this.toast("تمت إضافة خطوة");
    this.closeStepModal();
  }
}
