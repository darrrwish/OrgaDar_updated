/**
 * @file googleDriveService.js
 * @ts-check
 */

/**
 * Google Drive backup via Google Identity Services (GIS) token client.
 *
 * This is a frontend-only integration intended for manual backup/restore
 * (and can be extended to auto-backup).
 */
export class GoogleDriveService {
  /**
   * @param {{
   *  clientId: string,
   *  appName: string,
   *  scopes?: string[]
   * }} opts
   */
  constructor(opts) {
    this.clientId = (opts.clientId || "").trim();
    this.appName = opts.appName || "OrgaDar";
    this.scopes = opts.scopes?.length
      ? opts.scopes
      : ["https://www.googleapis.com/auth/drive.appdata"];

    /** @type {string|null} */
    this.token = null;
    /** @type {ReturnType<typeof google.accounts.oauth2.initTokenClient> | null} */
    this.tokenClient = null;
  }

  /** @returns {boolean} */
  isConfigured() {
    return Boolean(this.clientId);
  }

  /** @returns {boolean} */
  isAvailable() {
    // The GIS script must be loaded in the page:
    // https://accounts.google.com/gsi/client
    return Boolean(
      typeof window !== "undefined" &&
        /** @type {any} */ (window).google?.accounts?.oauth2
    );
  }

  /** @returns {boolean} */
  isConnected() {
    return Boolean(this.token);
  }

  /**
   * Connect and obtain an OAuth access token.
   * @param {{prompt?: "consent"|""} } [options]
   * @returns {Promise<string>}
   */
  connect(options = {}) {
    return new Promise((resolve, reject) => {
      if (!this.isConfigured()) {
        reject(new Error("GOOGLE_OAUTH_CLIENT_ID is missing"));
        return;
      }
      if (!this.isAvailable()) {
        reject(new Error("Google Identity Services script not available"));
        return;
      }

      // Lazy init token client
      if (!this.tokenClient) {
        const googleAny = /** @type {any} */ (window).google;
        this.tokenClient = googleAny.accounts.oauth2.initTokenClient({
          client_id: this.clientId,
          scope: this.scopes.join(" "),
          callback: (resp) => {
            if (resp?.access_token) {
              this.token = resp.access_token;
              resolve(resp.access_token);
            } else {
              reject(new Error("Failed to obtain access token"));
            }
          }
        });
      }

      try {
        this.tokenClient.requestAccessToken({
          prompt: options.prompt ?? "consent"
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Revoke the token (logout).
   */
  disconnect() {
    const token = this.token;
    this.token = null;
    if (!token) return;

    try {
      const googleAny = /** @type {any} */ (window).google;
      googleAny.accounts.oauth2.revoke(token, () => {});
    } catch {
      // ignore
    }
  }

  /**
   * @param {string} url
   * @param {RequestInit} [init]
   */
  async apiFetch(url, init = {}) {
    if (!this.token) throw new Error("Not connected");
    const headers = new Headers(init.headers || {});
    headers.set("Authorization", `Bearer ${this.token}`);
    return fetch(url, { ...init, headers });
  }

  /**
   * Find backup file in appDataFolder.
   * @param {string} fileName
   */
  async findBackupFile(fileName) {
    const q = encodeURIComponent(`name='${fileName.replace(/'/g, "\\'")}' and 'appDataFolder' in parents and trashed=false`);
    const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime,size)`;
    const res = await this.apiFetch(url);
    if (!res.ok) throw new Error(`Drive list failed: ${res.status}`);
    const json = /** @type {{files?: any[]}} */ (await res.json());
    return json.files?.[0] ?? null;
  }

  /**
   * Upload JSON to Google Drive appDataFolder (create or overwrite).
   * @param {any} data
   * @param {{fileName?: string}} [options]
   * @returns {Promise<{fileId: string, modifiedTime?: string}>}
   */
  async backupJson(data, options = {}) {
    const fileName = options.fileName || "orgadar-backup.json";
    const existing = await this.findBackupFile(fileName);
    const fileId = existing?.id;

    const metadata = {
      name: fileName,
      mimeType: "application/json",
      parents: ["appDataFolder"]
    };
    const content = JSON.stringify(data, null, 2);

    const boundary = `-------orgadar_boundary_${Math.random().toString(16).slice(2)}`;
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json\r\n\r\n` +
      `${content}\r\n` +
      `--${boundary}--`;

    const url = fileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=id,modifiedTime`
      : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;

    const method = fileId ? "PATCH" : "POST";
    const res = await this.apiFetch(url, {
      method,
      headers: {
        "Content-Type": `multipart/related; boundary=${boundary}`
      },
      body
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Drive upload failed: ${res.status} ${txt}`);
    }
    const json = /** @type {{id: string, modifiedTime?: string}} */ (await res.json());
    return { fileId: json.id, modifiedTime: json.modifiedTime };
  }

  /**
   * Download backup and parse JSON.
   * @param {{fileName?: string}} [options]
   * @returns {Promise<any>}
   */
  async restoreJson(options = {}) {
    const fileName = options.fileName || "orgadar-backup.json";
    const existing = await this.findBackupFile(fileName);
    if (!existing?.id) throw new Error("Backup file not found");

    const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existing.id)}?alt=media`;
    const res = await this.apiFetch(url);
    if (!res.ok) throw new Error(`Drive download failed: ${res.status}`);
    const text = await res.text();
    return JSON.parse(text);
  }
}
