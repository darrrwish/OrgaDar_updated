/**
 * @file constants.js
 * @description App-wide constants & defaults.
 * @ts-check
 */

export const APP_VERSION = "2.1.0";

/** Storage keys (v2) */
export const STORAGE_KEYS = Object.freeze({
  settings: "pd_settings_v2",
  user: "pd_user_v2",
  tasks: "pd_tasks_v2",
  notes: "pd_notes_v2",
  ideas: "pd_ideas_v2",
  paths: "pd_paths_v2",
  notifications: "pd_notifications_v2",
  backup: "pd_backup_v2",
  meta: "pd_meta_v2"
});

/** Legacy storage keys (from your original single-file version) */
export const LEGACY_KEYS = Object.freeze({
  birthDate: "user_birth_date",
  ayah: "daily_ayah",
  ayahDate: "daily_ayah_date",
  quote: "current_quote",
  notifications: "user_notifications",
  settings: "user_settings",
  tasks: "user_tasks",
  notes: "user_notes",
  ideas: "user_ideas",
  paths: "user_paths",
  userName: "user_name"
});

/** Default settings */
export const DEFAULT_SETTINGS = Object.freeze({
  theme: "dark",          // "dark" | "light"
  notifications: true,
  autoRefresh: true,
  language: "ar",         // "ar" | "en"
  userName: "مستخدم",
  // AI (DeepSeek)
  deepseekApiKey: "",
  deepseekBaseUrl: "https://api.deepseek.com",
  deepseekModel: "deepseek-chat",
  // Google Drive
  driveLastBackupAt: null
});

/** Default ayahs (fallback when offline / API fails) */
export const DEFAULT_AYAHS = Object.freeze([
  {
    text: "وَأَن لَّيْسَ لِلْإِنسَانِ إِلَّا مَا سَعَىٰ",
    surah: "النجم",
    number: 39,
    tafsir: "لكل إنسان جزاء سعيه وعمله، ولا يحمل وزر غيره"
  }
]);

/** Default quotes (fallback when offline / API fails) */
export const DEFAULT_QUOTES = Object.freeze([
  {
    content: "النجاح هو مجموع مجهودات صغيرة تتكرر يوماً بعد يوم.",
    author: "روبرت كولير",
    source: "كتاب 'The Secret of the Ages'"
  }
]);

/** Sample content for first run */
export const SEED = Object.freeze({
  tasks: [
    {
      id: "t1",
      title: "إكمال تقرير المشروع",
      date: new Date().toISOString().split("T")[0],
      priority: "medium",
      completed: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "t2",
      title: "اجتماع فريق العمل",
      date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      priority: "high",
      completed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ],
  notes: [
    {
      id: "n1",
      title: "أفكار لتطوير التطبيق",
      content: "يمكن إضافة ميزة التقويم الشهري الكامل مع إمكانية إضافة أحداث ومهام محددة بالتواريخ.",
      createdAt: new Date(Date.now() - 172800000).toISOString(),
      updatedAt: new Date(Date.now() - 172800000).toISOString()
    }
  ],
  ideas: [
    {
      id: "i1",
      title: "تطبيق لإدارة الوقت",
      description: "تطبيق يساعد على تنظيم المهام وتتبع الإنتاجية",
      category: "project",
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString()
    }
  ],
  paths: [
    {
      id: "p1",
      name: "مسار تطوير الويب",
      description: "تعلم تطوير الويب من الصفر حتى الاحتراف",
      startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0],
      endDate: new Date(new Date().getFullYear(), 11, 31).toISOString().split("T")[0],
      progress: 65,
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ],
  notifications: [
    {
      id: "no1",
      title: "مهمة جديدة",
      message: "لديك مهمة جديدة في قائمة المهام",
      time: "منذ 10 دقائق",
      read: false,
      icon: "task_alt",
      createdAt: new Date().toISOString()
    },
    {
      id: "no2",
      title: "تذكير",
      message: "موعد اجتماع فريق العمل بعد ساعة",
      time: "منذ ساعة",
      read: false,
      icon: "schedule",
      createdAt: new Date().toISOString()
    },
    {
      id: "no3",
      title: "تحديث النظام",
      message: "تم تحديث لوحة التحكم بنجاح",
      time: "منذ يومين",
      read: true,
      icon: "update",
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString()
    }
  ]
});
