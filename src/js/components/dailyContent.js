/**
 * @file dailyContent.js
 * @ts-check
 */

import { qs } from "../utils/dom.js";
import { escapeHTML } from "../utils/escape.js";

/**
 * @param {{
 *  store: import("../store/store.js").Store,
 *  ayahService: import("../services/ayahService.js").AyahService,
 *  quoteService: import("../services/quoteService.js").QuoteService,
 *  toast: import("./toast.js").Toast
 * }} deps
 */
export function setupDailyContent(deps) {
  const { store, ayahService, quoteService, toast } = deps;

  const ayahText = qs("#ayahText");
  const ayahInfo = qs("#ayahInfo");
  const ayahTafsir = qs("#ayahTafsirText");
  const refreshAyah = qs("#refreshAyah");

  const quoteText = qs("#quoteText");
  const quoteAuthor = qs("#quoteAuthor");
  const quoteSource = qs("#quoteSource");
  const refreshQuote = qs("#refreshQuote");

  /**
   * @param {HTMLElement|null} el
   */
  const removeSkeleton = (el) => el?.classList.remove("skeleton");

  async function loadAyah(force = false) {
    try {
      const data = await ayahService.getAyah({ force });
      if (ayahText) ayahText.innerHTML = escapeHTML(data.text);
      if (ayahInfo) ayahInfo.textContent = `${data.surah} • آية ${data.number}`;
      if (ayahTafsir) ayahTafsir.textContent = data.tafsir || "—";
      removeSkeleton(ayahText);
      removeSkeleton(ayahInfo);
      removeSkeleton(ayahTafsir);
    } catch {
      toast.show("تعذر تحميل الآية", "error");
    }
  }

  async function loadQuote(force = false) {
    try {
      const data = await quoteService.getQuote({ force });
      if (quoteText) quoteText.textContent = data.content;
      if (quoteAuthor) quoteAuthor.textContent = data.author;
      if (quoteSource) quoteSource.textContent = data.source || "";
      removeSkeleton(quoteText);
      removeSkeleton(quoteAuthor);
      removeSkeleton(quoteSource);
    } catch {
      toast.show("تعذر تحميل الاقتباس", "error");
    }
  }

  refreshAyah?.addEventListener("click", () => loadAyah(true));
  refreshQuote?.addEventListener("click", () => loadQuote(true));

  // Auto refresh on first load
  const init = () => {
    const st = store.getState();
    if (st.settings.autoRefresh) {
      loadAyah(false);
      loadQuote(false);
    } else {
      // still load cached if exists
      loadAyah(false);
      loadQuote(false);
    }
  };

  init();

  return { loadAyah, loadQuote };
}
