/**
 * @file ayahService.js
 * @ts-check
 */

import { DEFAULT_AYAHS } from "../constants.js";
import { todayISO } from "../utils/date.js";

/**
 * @typedef {{text:string,surah:string,number:number,tafsir:string}} AyahData
 */

const AYAH_CACHE_KEY = "pd_ayah_cache_v2";
const AYAH_CACHE_DATE_KEY = "pd_ayah_cache_date_v2";

export class AyahService {
  /**
   * @param {{storage: import("../utils/storage.js").Storage}} deps
   */
  constructor(deps) {
    this.storage = deps.storage;
  }

  /**
   * @param {{force?:boolean}} [opts]
   * @returns {Promise<AyahData>}
   */
  async getAyah(opts = {}) {
    const force = Boolean(opts.force);
    const today = todayISO();

    const savedDate = this.storage.get(AYAH_CACHE_DATE_KEY);
    const saved = this.storage.getJSON(AYAH_CACHE_KEY, null);

    if (!force && savedDate === today && saved && typeof saved === "object") {
      return /** @type {AyahData} */ (saved);
    }

    // Try API
    try {
      const res = await fetch("https://api.alquran.cloud/v1/ayah/random", { cache: "no-store" });
      const json = await res.json();

      if (json?.code === 200 && json?.data?.text) {
        let tafsir = "";
        try {
          const surahNo = json.data.surah?.number;
          const ayahNo = json.data.numberInSurah;
          if (surahNo && ayahNo) {
            const tafsirRes = await fetch(`https://api.alquran.cloud/v1/ayah/${surahNo}:${ayahNo}/ar.muyassar`, { cache: "no-store" });
            const tafsirJson = await tafsirRes.json();
            tafsir = tafsirJson?.data?.text ? String(tafsirJson.data.text) : "";
          }
        } catch {
          tafsir = "";
        }

        const ayah = /** @type {AyahData} */ ({
          text: String(json.data.text),
          surah: String(json.data.surah?.name ?? ""),
          number: Number(json.data.numberInSurah ?? 0),
          tafsir: tafsir || "—"
        });

        this.storage.setJSON(AYAH_CACHE_KEY, ayah);
        this.storage.set(AYAH_CACHE_DATE_KEY, today);
        return ayah;
      }

      throw new Error("Bad ayah response");
    } catch {
      // Fallback local
      const randomIndex = Math.floor(Math.random() * DEFAULT_AYAHS.length);
      const ayah = DEFAULT_AYAHS[randomIndex];

      this.storage.setJSON(AYAH_CACHE_KEY, ayah);
      this.storage.set(AYAH_CACHE_DATE_KEY, today);
      return ayah;
    }
  }
}
