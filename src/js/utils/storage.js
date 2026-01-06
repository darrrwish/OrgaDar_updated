/**
 * @file storage.js
 * @ts-check
 */

import { debounce } from "./debounce.js";

/**
 * A small wrapper around localStorage with:
 * - in-memory cache (reduces repeated reads)
 * - safe JSON parsing
 * - debounced writes (optional)
 */
export class Storage {
  /**
   * @param {{prefix?:string}} [opts]
   */
  constructor(opts = {}) {
    this.prefix = opts.prefix ?? "";
    /** @type {Map<string, string | null>} */
    this.cache = new Map();
    /** @type {Map<string, (value:any)=>void>} */
    this.debouncedSetters = new Map();
  }

  /** @param {string} key */
  k(key) {
    return this.prefix ? `${this.prefix}:${key}` : key;
  }

  /**
   * @param {string} key
   * @returns {string | null}
   */
  get(key) {
    const kk = this.k(key);
    if (this.cache.has(kk)) return this.cache.get(kk) ?? null;

    try {
      const v = localStorage.getItem(kk);
      this.cache.set(kk, v);
      return v;
    } catch {
      return null;
    }
  }

  /**
   * @param {string} key
   * @param {string} value
   */
  set(key, value) {
    const kk = this.k(key);
    this.cache.set(kk, value);
    try {
      localStorage.setItem(kk, value);
    } catch {
      // ignore quota or privacy mode
    }
  }

  /**
   * Debounced set (useful for frequent writes).
   * @param {string} key
   * @param {string} value
   * @param {number} waitMs
   */
  setDebounced(key, value, waitMs = 200) {
    const kk = this.k(key);
    this.cache.set(kk, value);

    if (!this.debouncedSetters.has(kk)) {
      const fn = debounce((val) => {
        try { localStorage.setItem(kk, val); } catch {}
      }, waitMs);
      this.debouncedSetters.set(kk, fn);
    }
    const setter = this.debouncedSetters.get(kk);
    setter?.(value);
  }

  /** @param {string} key */
  remove(key) {
    const kk = this.k(key);
    this.cache.delete(kk);
    try { localStorage.removeItem(kk); } catch {}
  }

  clear() {
    this.cache.clear();
    try { localStorage.clear(); } catch {}
  }

  /**
   * @template T
   * @param {string} key
   * @param {T} fallback
   * @returns {T}
   */
  getJSON(key, fallback) {
    const raw = this.get(key);
    if (!raw) return fallback;
    try {
      // @ts-ignore
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  /**
   * @param {string} key
   * @param {any} value
   * @param {{debounceMs?:number}} [opts]
   */
  setJSON(key, value, opts = {}) {
    const str = JSON.stringify(value);
    if (opts.debounceMs && opts.debounceMs > 0) {
      this.setDebounced(key, str, opts.debounceMs);
    } else {
      this.set(key, str);
    }
  }
}
