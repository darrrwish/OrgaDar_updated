import { qs } from "../utils/dom.js";
import { uid } from "../utils/uid.js";
import { debounce } from "../utils/debounce.js";
import { formatRelativeTime } from "../utils/date.js";

/**
 * @typedef {import("../store/store.js").Note} Note
 * @typedef {import("../store/store.js").AppState} AppState
 */

const NOTE_FILTERS = /** @type {const} */ (["all", "general", "personal", "work", "ideas", "lists"]);

/** @param {string} c */
function normalizeCategory(c) {
  const v = (c || "").toLowerCase().trim();
  if (NOTE_FILTERS.includes(/** @type {any} */ (v))) return v;
  // Accept Arabic labels
  const map = {
    "عام": "general",
    "شخصي": "personal",
    "عمل": "work",
    "أفكار": "ideas",
    "افكار": "ideas",
    "قوائم": "lists",
  };
  return map[v] || "general";
}

/** @param {string} c @param {"ar"|"en"} lang */
function labelForCategory(c, lang) {
  const key = normalizeCategory(c);
  if (lang === "en") {
    const en = { general: "General", personal: "Personal", work: "Work", ideas: "Ideas", lists: "Lists" };
    return en[key] || "General";
  }
  const ar = { general: "عام", personal: "شخصي", work: "عمل", ideas: "أفكار", lists: "قوائم" };
  return ar[key] || "عام";
}

/**
 * @param {Note} n
 * @param {"ar"|"en"} lang
 */
function noteCard(n, lang) {
  const title = escapeHtml(n.title || (lang === "en" ? "Untitled" : "بدون عنوان"));
  const snippet = escapeHtml(snippetText(n.content || "", 160));
  const badge = labelForCategory(n.category || "general", lang);
  const when = formatRelativeTime(n.updatedAt || n.createdAt, lang);

  return `
    <div class="break-inside-avoid rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-900/5 transition-all hover:shadow-md dark:bg-surface-dark dark:ring-white/5 group cursor-pointer" data-note-id="${n.id}">
      <h3 class="mb-2 text-sm font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors">${title}</h3>
      <p class="mb-3 text-xs leading-relaxed text-gray-500 dark:text-[#c8a992]/80 line-clamp-4">${snippet || "&nbsp;"}</p>
      <div class="flex items-center justify-between border-t border-gray-50 pt-3 dark:border-white/5">
        <span class="rounded-md bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">${escapeHtml(badge)}</span>
        <span class="text-[10px] text-gray-400">${escapeHtml(when)}</span>
      </div>
    </div>
  `;
}

/** @param {string} s */
function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#039;");
}

/** @param {string} t @param {number} max */
function snippetText(t, max) {
  const clean = t.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}

export class NotesController {
  /**
   * @param {{store:any, toast:any, router:any}} deps
   */
  constructor({ store, toast, router }) {
    this.store = store;
    this.toast = toast;
    this.router = router;

    // List page
    this.searchEl = /** @type {HTMLInputElement|null} */ (qs("#notesSearch"));
    this.filterBtns = Array.from(document.querySelectorAll("[data-note-filter]"));
    this.listEl = qs("#notesMasonry");
    this.emptyEl = qs("#notesEmpty");
    this.openEditorBtn = qs("#openNoteEditorBtn");

    // Editor page
    this.editorTitle = /** @type {HTMLInputElement|null} */ (qs("#noteEditorTitle"));
    this.editorCategory = /** @type {HTMLSelectElement|null} */ (qs("#noteEditorCategory"));
    this.editorContent = /** @type {HTMLTextAreaElement|null} */ (qs("#noteEditorContent"));
    this.editorSaveBtn = qs("#noteEditorSaveBtn");
    this.editorDeleteBtn = qs("#noteEditorDeleteBtn");
    this.editorBackBtn = qs("#noteEditorBackBtn");
    this.editorCancelBtn = qs("#noteEditorCancelBtn");

    this.currentNoteId = null;
    this.filter = "all";
    this.query = "";

    this.openEditorBtn?.addEventListener("click", () => this.openEditor(null));
    this.editorBackBtn?.addEventListener("click", () => this.closeEditor());
    this.editorCancelBtn?.addEventListener("click", () => this.closeEditor());
    this.editorDeleteBtn?.addEventListener("click", () => this.deleteCurrent());
    this.editorSaveBtn?.addEventListener("click", () => this.save());

    this.filterBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const f = b.getAttribute("data-note-filter") || "all";
        if (!NOTE_FILTERS.includes(/** @type {any} */ (f)) && f !== "all") return;
        this.filter = f;
        this.updateFilterChips();
        this.render();
      });
    });

    const onSearch = debounce(() => {
      this.query = (this.searchEl?.value || "").trim().toLowerCase();
      this.render();
    }, 200);
    this.searchEl?.addEventListener("input", onSearch);

    // Card click -> editor
    this.listEl?.addEventListener("click", (e) => {
      const target = /** @type {HTMLElement|null} */ (e.target);
      const card = target?.closest?.("[data-note-id]");
      const id = card?.getAttribute?.("data-note-id");
      if (id) this.openEditor(id);
    });

    this.unsubscribe = this.store.subscribe(() => this.render());
    this.updateFilterChips();
    this.render();
  }

  updateFilterChips() {
    this.filterBtns.forEach((b) => {
      const f = b.getAttribute("data-note-filter") || "all";
      const active = f === this.filter;
      b.classList.toggle("bg-primary", active);
      b.classList.toggle("text-white", active);
      b.classList.toggle("shadow-sm", active);
      b.classList.toggle("shadow-primary/25", active);
      b.classList.toggle("bg-white", !active);
      b.classList.toggle("dark:bg-surface-dark", !active);
      b.classList.toggle("text-gray-600", !active);
      b.classList.toggle("dark:text-[#c8a992]", !active);
    });
  }

  /** @param {string|null} noteId */
  openEditor(noteId) {
    this.currentNoteId = noteId;

    const st = /** @type {AppState} */ (this.store.getState());
    const note = noteId ? st.notes.find((n) => n.id === noteId) : null;

    if (this.editorTitle) this.editorTitle.value = note?.title || "";
    if (this.editorContent) this.editorContent.value = note?.content || "";
    if (this.editorCategory) this.editorCategory.value = normalizeCategory(note?.category || "general");

    if (this.editorDeleteBtn) {
      this.editorDeleteBtn.classList.toggle("hidden", !noteId);
    }

    this.router?.go?.("noteEditorPage");
    setTimeout(() => this.editorTitle?.focus(), 50);
  }

  closeEditor() {
    this.currentNoteId = null;
    this.router?.go?.("notesPage");
  }

  deleteCurrent() {
    if (!this.currentNoteId) return;
    this.store.dispatch({ type: "NOTE_DELETE", payload: { id: this.currentNoteId } });
    this.toast?.show?.("تم حذف الملاحظة");
    this.closeEditor();
  }

  save() {
    const title = (this.editorTitle?.value || "").trim();
    const content = (this.editorContent?.value || "").trim();
    const category = normalizeCategory(this.editorCategory?.value || "general");

    if (!title && !content) {
      this.toast?.show?.("اكتب عنواناً أو محتوى");
      this.editorTitle?.focus();
      return;
    }

    const now = new Date().toISOString();

    if (this.currentNoteId) {
      this.store.dispatch({
        type: "NOTE_UPDATE",
        payload: {
          id: this.currentNoteId,
          title: title || "",
          content,
          category,
          updatedAt: now,
        },
      });
      this.toast?.show?.("تم حفظ التعديل");
    } else {
      /** @type {Note} */
      const note = {
        id: uid("n"),
        title: title || "",
        content,
        category,
        createdAt: now,
        updatedAt: now,
      };
      this.store.dispatch({ type: "NOTE_ADD", payload: note });
      this.toast?.show?.("تمت إضافة الملاحظة");
    }

    this.closeEditor();
  }

  /** @param {AppState} st */
  selectNotes(st) {
    let list = [...st.notes];
    // Search
    if (this.query) {
      const q = this.query;
      list = list.filter((n) =>
        (n.title || "").toLowerCase().includes(q) || (n.content || "").toLowerCase().includes(q)
      );
    }
    // Filter
    if (this.filter !== "all") {
      list = list.filter((n) => normalizeCategory(n.category || "general") === this.filter);
    }
    // Sort: latest updated
    list.sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));
    return list;
  }

  render() {
    if (!this.listEl) return;
    const st = /** @type {AppState} */ (this.store.getState());
    const lang = st.settings.language || "ar";

    const list = this.selectNotes(st);
    if (list.length === 0) {
      this.listEl.innerHTML = "";
      this.emptyEl?.classList.remove("hidden");
      return;
    }
    this.emptyEl?.classList.add("hidden");
    this.listEl.innerHTML = list.map((n) => noteCard(n, lang)).join("");
  }
}
