/**
 * @file quoteService.js
 * @ts-check
 */

import { DEFAULT_QUOTES } from "../constants.js";

/**
 * @typedef {{content:string,author:string,source:string}} QuoteData
 */

const QUOTE_CACHE_KEY = "pd_quote_cache_v2";

export class QuoteService {
  /**
   * @param {{storage: import("../utils/storage.js").Storage}} deps
   */
  constructor(deps) {
    this.storage = deps.storage;
  }

  /**
   * @param {{force?:boolean}} [opts]
   * @returns {Promise<QuoteData>}
   */
  async getQuote(opts = {}) {
    const force = Boolean(opts.force);

    const saved = this.storage.getJSON(QUOTE_CACHE_KEY, null);
    if (!force && saved && typeof saved === "object" && saved.content) {
      return /** @type {QuoteData} */ (saved);
    }

    try {
      const res = await fetch("https://api.quotable.io/random?maxLength=100", { cache: "no-store" });
      const data = await res.json();
      if (data?.content) {
        const q = /** @type {QuoteData} */ ({
          content: String(data.content),
          author: String(data.author ?? "—"),
          source: "Quotable API"
        });
        this.storage.setJSON(QUOTE_CACHE_KEY, q);
        return q;
      }
      throw new Error("Bad quote response");
    } catch {
      const randomIndex = Math.floor(Math.random() * DEFAULT_QUOTES.length);
      const q = DEFAULT_QUOTES[randomIndex];
      this.storage.setJSON(QUOTE_CACHE_KEY, q);
      return q;
    }
  }
}
