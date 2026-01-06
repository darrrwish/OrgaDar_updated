/**
 * @file pocketbaseService.js
 * @ts-check
 */

/**
 * Minimal PocketBase REST client (frontend-only).
 *
 * Important: Do not store admin tokens in the frontend.
 * Use public collection rules (or authenticated user tokens) instead.
 */
export class PocketBaseService {
  /**
   * @param {{ baseUrl: string }} opts
   */
  constructor(opts) {
    this.baseUrl = (opts.baseUrl || "").replace(/\/+$/, "");

    /** @type {string|null} */
    this.authToken = null;
  }

  /**
   * @param {string} token
   */
  setAuthToken(token) {
    this.authToken = token || null;
  }

  /**
   * @param {string} path
   * @param {RequestInit} [init]
   */
  async apiFetch(path, init = {}) {
    if (!this.baseUrl) throw new Error("PocketBase baseUrl not set");
    const url = `${this.baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;

    const headers = new Headers(init.headers || {});
    headers.set("Content-Type", "application/json");
    if (this.authToken) headers.set("Authorization", this.authToken);

    const res = await fetch(url, { ...init, headers });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`PocketBase request failed: ${res.status} ${txt}`);
    }
    return res.json();
  }

  /**
   * Create a feedback record.
   * Expected collection name: "feedback"
   *
   * @param {{
   *  type: "bug"|"tip"|"feature",
   *  subject: string,
   *  message: string,
   *  contact: string,
   *  meta?: Record<string, any>
   * }} payload
   */
  async createFeedback(payload) {
    const body = {
      type: payload.type,
      subject: payload.subject,
      message: payload.message,
      contact: payload.contact,
      meta: payload.meta ?? {}
    };

    return this.apiFetch("/api/collections/feedback/records", {
      method: "POST",
      body: JSON.stringify(body)
    });
  }
}
