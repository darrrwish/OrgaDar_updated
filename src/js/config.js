/**
 * @file config.js
 * @description Runtime configuration (safe for frontend).
 *
 * ملاحظة: لا تضع أي مفاتيح سرّية هنا.
 * - Google OAuth Client ID ليس سرياً ويمكن وضعه هنا.
 */

export const APP_NAME = "OrgaDar";

// PocketBase
export const POCKETBASE_URL = "https://pb.ahmeddarwish.info";

// Google Drive Backup (Google Identity Services)
// ضع Client ID الخاص بك من Google Cloud Console.
// مثال: "1234567890-abcdefg.apps.googleusercontent.com"
export const GOOGLE_OAUTH_CLIENT_ID = "";

// Scopes
// - drive.appdata: حفظ/قراءة ملف النسخة الاحتياطية داخل appDataFolder فقط (مفضل)
// - drive.file: يسمح بإدارة الملفات التي ينشئها التطبيق (بديل)
export const GOOGLE_DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.appdata"];
