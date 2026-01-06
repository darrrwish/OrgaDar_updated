import { qs } from "../utils/dom.js";
import { uid } from "../utils/uid.js";
import { debounce } from "../utils/debounce.js";
import { formatRelativeTime } from "../utils/date.js";
import { deepseekChat } from "../services/deepseekService.js";

/**
 * @typedef {import("../store/store.js").Idea} Idea
 * @typedef {import("../store/store.js").IdeaStatus} IdeaStatus
 * @typedef {import("../store/store.js").AppState} AppState
 */

const IDEA_FILTERS = /** @type {const} */ (["all", "new", "in_progress", "postponed", "done"]);

/** @param {IdeaStatus} s */
function statusLabel(s, lang) {
  if (lang === "en") {
    switch (s) {
      case "in_progress":
        return "In progress";
      case "postponed":
        return "Postponed";
      case "done":
        return "Done";
      default:
        return "New";
    }
  }
  switch (s) {
    case "in_progress":
      return "قيد التنفيذ";
    case "postponed":
      return "مؤجلة";
    case "done":
      return "مكتملة";
    default:
      return "فكرة جديدة";
  }
}

/** @param {IdeaStatus} s */
function statusBadgeClass(s) {
  // Keep within OrgaDar palette: primary + neutrals
  switch (s) {
    case "in_progress":
      return "bg-primary/10 text-primary";
    case "done":
      return "bg-primary text-white";
    case "postponed":
      return "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300";
    default:
      return "bg-primary/10 text-primary";
  }
}

/** @param {IdeaStatus} s */
function nextStatus(s) {
  switch (s) {
    case "new":
      return "in_progress";
    case "in_progress":
      return "postponed";
    case "postponed":
      return "done";
    default:
      return "new";
  }
}

/** @param {string} raw */
function splitIdeaText(raw) {
  const text = (raw ?? "").trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const title = (lines[0] ?? "").slice(0, 120);
  const description = lines.slice(1).join("\n").trim();
  return { title, description };
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#039;");
}

/** @param {Idea} i */
function ideaCard(i, lang) {
  const badge = statusLabel(i.status, lang);
  const rel = formatRelativeTime(i.createdAt, lang);
  const title = escapeHtml(i.title);
  const desc = escapeHtml(i.description || "");
  const hasDesc = Boolean(i.description?.trim());

  return `
    <div class="group rounded-2xl bg-white dark:bg-surface-dark p-4 shadow-sm ring-1 ring-gray-900/5 dark:ring-white/5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${statusBadgeClass(i.status)} cursor-pointer" data-idea-status="${i.id}" title="${lang === "en" ? "Change status" : "تغيير الحالة"}">
              ${badge}
            </span>
            <span class="text-[10px] text-gray-400 dark:text-gray-500">${rel}</span>
          </div>
          <h4 class="mt-2 text-base font-extrabold text-gray-900 dark:text-white break-words">${title}</h4>
          ${hasDesc ? `<p class="mt-1 text-xs leading-relaxed text-gray-500 dark:text-[#c8a992]/80 break-words">${desc}</p>` : ""}
        </div>
        <div class="flex shrink-0 flex-col gap-2">
          <button class="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/5 dark:text-[#c8a992] dark:hover:bg-white/10" data-idea-edit="${i.id}" aria-label="edit">
            <span class="material-symbols-outlined text-[20px]">edit</span>
          </button>
          <button class="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/5 dark:text-[#c8a992] dark:hover:bg-white/10" data-idea-delete="${i.id}" aria-label="delete">
            <span class="material-symbols-outlined text-[20px]">delete</span>
          </button>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-between">
        <button class="text-xs font-bold text-primary hover:text-primary/80" data-idea-ai="${i.id}">
          <span class="inline-flex items-center gap-1">
            <span class="material-symbols-outlined text-[16px]">auto_awesome</span>
            ${lang === "en" ? "AI Plan" : "اطلب من AI وضع خطة"}
          </span>
        </button>
      </div>
    </div>
  `;
}

export class IdeasController {
  /**
   * @param {{store:any, toast:any, router?:any}} deps
   */
  constructor({ store, toast, router }) {
    this.store = store;
    this.toast = toast;
    this.router = router;

    this.ideaInput = /** @type {HTMLTextAreaElement|null} */ (qs("#ideaInput"));
    this.charCountEl = qs("#ideaCharCount");
    this.saveBtn = qs("#saveIdeaBtn");
    this.search = /** @type {HTMLInputElement|null} */ (qs("#ideasSearch"));
    this.listEl = qs("#ideasList");
    this.emptyEl = qs("#ideasEmpty");
    this.countPill = qs("#ideasCountPill");

    // Filter chips
    this.activeFilter = /** @type {typeof IDEA_FILTERS[number]} */ ("all");
    document.querySelectorAll("[data-idea-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.getAttribute("data-idea-filter") || "all";
        if (!IDEA_FILTERS.includes(/** @type {any} */ (f))) return;
        this.activeFilter = /** @type {any} */ (f);
        this.updateFilterChips();
        this.render();
      });
    });

    // Modal
    this.aiModal = qs("#aiPlanModal");
    this.aiClose = qs("#aiPlanCloseBtn");
    this.aiText = qs("#aiPlanText");
    this.aiSubtitle = qs("#aiPlanSubtitle");
    this.aiCopy = qs("#aiPlanCopyBtn");
    this.aiSaveNote = qs("#aiPlanSaveAsNoteBtn");

    this.aiClose?.addEventListener("click", () => this.hideAiModal());
    this.aiCopy?.addEventListener("click", async () => {
      const text = this.aiText?.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        this.toast.success(this.lang() === "en" ? "Copied" : "تم النسخ");
      } catch {
        this.toast.error(this.lang() === "en" ? "Copy failed" : "تعذر النسخ");
      }
    });
    this.aiSaveNote?.addEventListener("click", () => this.savePlanAsNote());

    this.editingId = /** @type {string|null} */ (null);
    this.lastAi = /** @type {{ideaId:string, plan:string} | null} */ (null);

    this.ideaInput?.addEventListener(
      "input",
      debounce(() => this.updateCharCount(), 50)
    );
    this.search?.addEventListener(
      "input",
      debounce(() => this.render(), 200)
    );
    this.saveBtn?.addEventListener("click", () => this.saveIdea());

    // Delegated actions
    this.listEl?.addEventListener("click", (e) => this.onListClick(e));

    this.unsubscribe = this.store.subscribe(() => this.render());
    this.updateFilterChips();
    this.updateCharCount();
    this.render();
  }

  destroy() {
    try {
      this.unsubscribe?.();
    } catch {}
  }

  lang() {
    return this.store.getState().settings.language || "ar";
  }

  updateCharCount() {
    if (!this.charCountEl || !this.ideaInput) return;
    const max = 280;
    const n = (this.ideaInput.value || "").length;
    this.charCountEl.textContent = `${n}/${max}`;
    if (n > max) {
      this.charCountEl.classList.add("text-red-500");
    } else {
      this.charCountEl.classList.remove("text-red-500");
    }
  }

  updateFilterChips() {
    document.querySelectorAll("[data-idea-filter]").forEach((btn) => {
      const f = btn.getAttribute("data-idea-filter") || "all";
      const active = f === this.activeFilter;
      btn.classList.toggle("bg-primary", active);
      btn.classList.toggle("text-white", active);
      btn.classList.toggle("bg-white", !active);
      btn.classList.toggle("dark:bg-surface-dark", !active);
      btn.classList.toggle("text-gray-600", !active);
      btn.classList.toggle("dark:text-[#c8a992]", !active);
    });
  }

  clearComposer() {
    if (this.ideaInput) this.ideaInput.value = "";
    this.editingId = null;
    if (this.saveBtn) {
      this.saveBtn.textContent = this.lang() === "en" ? "Add" : "إضافة فكرة";
    }
    this.updateCharCount();
  }

  saveIdea() {
    const lang = this.lang();
    const raw = this.ideaInput?.value ?? "";
    const { title, description } = splitIdeaText(raw);
    if (!title) {
      this.toast.error(lang === "en" ? "Write an idea first" : "اكتب فكرة أولاً");
      return;
    }

    const now = new Date().toISOString();
    if (this.editingId) {
      this.store.dispatch({
        type: "IDEA_UPDATE",
        payload: { id: this.editingId, title, description, updatedAt: now }
      });
      this.toast.success(lang === "en" ? "Updated" : "تم التعديل");
    } else {
      const idea = /** @type {Idea} */ ({
        id: uid("i"),
        title,
        description,
        status: "new",
        createdAt: now,
        updatedAt: now
      });
      this.store.dispatch({ type: "IDEA_ADD", payload: idea });
      this.toast.success(lang === "en" ? "Added" : "تمت الإضافة");
    }

    this.clearComposer();
  }

  onListClick(e) {
    const el = /** @type {HTMLElement} */ (e.target);
    const btn = el.closest("[data-idea-delete],[data-idea-edit],[data-idea-ai],[data-idea-status]");
    if (!btn) return;

    const delId = btn.getAttribute("data-idea-delete");
    const editId = btn.getAttribute("data-idea-edit");
    const aiId = btn.getAttribute("data-idea-ai");
    const statusId = btn.getAttribute("data-idea-status");

    if (delId) {
      this.store.dispatch({ type: "IDEA_DELETE", payload: { id: delId } });
      this.toast.success(this.lang() === "en" ? "Deleted" : "تم الحذف");
      if (this.editingId === delId) this.clearComposer();
      return;
    }

    if (editId) {
      const idea = this.store.getState().ideas.find((x) => x.id === editId);
      if (!idea || !this.ideaInput) return;
      this.ideaInput.value = idea.description ? `${idea.title}\n${idea.description}` : idea.title;
      this.editingId = editId;
      if (this.saveBtn) this.saveBtn.textContent = this.lang() === "en" ? "Save" : "حفظ التعديل";
      this.updateCharCount();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (statusId) {
      const idea = this.store.getState().ideas.find((x) => x.id === statusId);
      if (!idea) return;
      const now = new Date().toISOString();
      this.store.dispatch({
        type: "IDEA_UPDATE",
        payload: { id: idea.id, status: nextStatus(idea.status), updatedAt: now }
      });
      return;
    }

    if (aiId) {
      this.generateAiPlan(aiId);
    }
  }

  showAiModal(title, plan) {
    this.lastAi = { ideaId: title, plan };
    if (this.aiText) this.aiText.textContent = plan;
    if (this.aiModal) this.aiModal.classList.remove("hidden");
  }

  hideAiModal() {
    if (this.aiModal) this.aiModal.classList.add("hidden");
  }

  async generateAiPlan(ideaId) {
    const st = /** @type {AppState} */ (this.store.getState());
    const lang = st.settings.language || "ar";
    const idea = st.ideas.find((x) => x.id === ideaId);
    if (!idea) return;

    const apiKey = (st.settings.deepseekApiKey || "").trim();
    const baseUrl = (st.settings.deepseekBaseUrl || "https://api.deepseek.com").trim();
    const model = (st.settings.deepseekModel || "deepseek-chat").trim();

    if (!apiKey) {
      this.toast.error(lang === "en" ? "Add your DeepSeek API key in Settings" : "أضف مفتاح DeepSeek في الإعدادات");
      this.router?.go?.("settingsPage");
      return;
    }

    if (this.aiModal) this.aiModal.classList.remove("hidden");
    if (this.aiText) this.aiText.textContent = lang === "en" ? "Generating..." : "جارِ التوليد...";
    if (this.aiSubtitle) this.aiSubtitle.textContent = idea.title;

    try {
      const promptAr = `اكتب خطة عملية مختصرة (7-12 خطوة) لتحويل الفكرة التالية إلى مشروع قابل للتنفيذ.\n\nالعنوان: ${idea.title}\nالوصف: ${idea.description || "-"}\n\nاكتبها بنقاط مرقمة وبشكل واضح.`;
      const promptEn = `Write a short, practical plan (7-12 steps) to turn this idea into an executable project.\n\nTitle: ${idea.title}\nDescription: ${idea.description || "-"}\n\nUse a numbered list.`;

      const messages = [
        {
          role: "system",
          content:
            lang === "en"
              ? "You are a helpful product/project planner."
              : "أنت مساعد يكتب خطط مشاريع عملية وبسيطة."
        },
        { role: "user", content: lang === "en" ? promptEn : promptAr }
      ];

      const data = await deepseekChat({ apiKey, baseUrl, model, messages, max_tokens: 700 });
      const plan = data?.choices?.[0]?.message?.content?.trim() || "";
      if (!plan) throw new Error("Empty response");

      this.lastAi = { ideaId, plan };
      if (this.aiText) this.aiText.textContent = plan;
    } catch (err) {
      console.error(err);
      if (this.aiText) {
        this.aiText.textContent =
          lang === "en"
            ? "Failed to generate plan. Check your key / CORS / network."
            : "فشل توليد الخطة. تحقق من المفتاح / CORS / الشبكة.";
      }
    }
  }

  savePlanAsNote() {
    const st = this.store.getState();
    const lang = st.settings.language || "ar";
    if (!this.lastAi?.plan) {
      this.toast.error(lang === "en" ? "No plan" : "لا توجد خطة");
      return;
    }

    const idea = st.ideas.find((x) => x.id === this.lastAi.ideaId);
    const now = new Date().toISOString();
    this.store.dispatch({
      type: "NOTE_ADD",
      payload: {
        id: uid("n"),
        title: lang === "en" ? `Plan: ${idea?.title || "Idea"}` : `خطة: ${idea?.title || "فكرة"}`,
        content: this.lastAi.plan,
        category: "ideas",
        createdAt: now,
        updatedAt: now
      }
    });

    this.toast.success(lang === "en" ? "Saved as note" : "تم حفظها كملاحظة");
    this.hideAiModal();
    // Optional: jump user to notes
    // this.router?.go?.("notesPage");
  }

  /** @param {Idea[]} ideas */
  filterIdeas(ideas) {
    const q = (this.search?.value || "").trim().toLowerCase();
    let list = ideas;

    if (this.activeFilter !== "all") {
      list = list.filter((x) => x.status === this.activeFilter);
    }
    if (q) {
      list = list.filter((x) => `${x.title} ${x.description}`.toLowerCase().includes(q));
    }
    return list;
  }

  render() {
    const st = /** @type {AppState} */ (this.store.getState());
    const lang = st.settings.language || "ar";
    const list = this.filterIdeas(st.ideas);

    if (this.countPill) this.countPill.textContent = String(list.length);

    if (!this.listEl || !this.emptyEl) return;
    if (list.length === 0) {
      this.listEl.innerHTML = "";
      this.emptyEl.classList.remove("hidden");
      return;
    }
    this.emptyEl.classList.add("hidden");
    this.listEl.innerHTML = list.map((i) => ideaCard(i, lang)).join("");
  }
}
