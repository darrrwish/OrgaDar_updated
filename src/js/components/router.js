/**
 * @file router.js
 * @ts-check
 */

import { qsa, qs, setText } from "../utils/dom.js";

/**
 * Pages that should keep their parent tab active in the bottom navigation.
 * (e.g. add/edit screens that belong to a main section)
 */
const NAV_GROUP = Object.freeze({
  taskNewPage: "tasksPage",
  noteEditorPage: "notesPage",
  pathDetailPage: "pathsPage"
});

/**
 * Very small "router" for switching between page sections.
 */
export class Router {
  /**
   * @param {{
   *  pageTitleEl: HTMLElement,
   *  navSelector: string,
   *  pageSelector: string,
   *  titles: Record<string,string>,
   *  onChange?: (pageId:string, previousPageId?: string)=>void
   * }} opts
   */
  constructor(opts) {
    this.pageTitleEl = opts.pageTitleEl;
    this.navSelector = opts.navSelector;
    this.pageSelector = opts.pageSelector;
    this.titles = opts.titles;
    this.onChange = opts.onChange;

    /** @type {string} */
    this.current = "homePage";

    /** @type {string} */
    this.previous = "homePage";

    this.navItems = /** @type {HTMLButtonElement[]} */ (qsa(this.navSelector));
    this.pages = /** @type {HTMLElement[]} */ (qsa(this.pageSelector));

    this.bind();
  }

  bind() {
    for (const item of this.navItems) {
      item.addEventListener("click", () => {
        const page = item.dataset.page;
        if (page) this.go(page);
      });
    }
  }

  /**
   * @param {string} pageId
   */
  go(pageId) {
    if (this.current === pageId) return;

    const prev = this.current;

    const target = qs(`#${pageId}`);
    if (!target) return;

    for (const p of this.pages) {
      p.classList.toggle("active", p.id === pageId);
    }

    const navActive = NAV_GROUP[pageId] || pageId;

    for (const item of this.navItems) {
      const active = item.dataset.page === navActive;
      item.classList.toggle("active", active);

      const icon = item.querySelector(".nav-symbol");
      const label = item.querySelector(".nav-label");

      if (active) {
        icon?.classList.remove("text-gray-400", "dark:text-[#c8a992]");
        icon?.classList.add("text-primary");
        label?.classList.remove("text-gray-400", "dark:text-[#c8a992]", "font-medium");
        label?.classList.add("text-primary", "font-bold");
        item.querySelector(".nav-icon")?.classList.add("bg-primary/10", "dark:bg-[#473324]");
      } else {
        icon?.classList.add("text-gray-400", "dark:text-[#c8a992]");
        icon?.classList.remove("text-primary");
        label?.classList.add("text-gray-400", "dark:text-[#c8a992]", "font-medium");
        label?.classList.remove("text-primary", "font-bold");
        item.querySelector(".nav-icon")?.classList.remove("bg-primary/10", "dark:bg-[#473324]");
      }
    }

    this.previous = prev;
    this.current = pageId;
    setText(this.pageTitleEl, this.titles[pageId] ?? "");

    Promise.resolve(this.onChange?.(pageId, prev)).catch(() => {});
  }
}
