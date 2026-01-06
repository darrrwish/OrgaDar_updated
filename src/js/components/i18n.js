/**
 * @file i18n.js
 * @ts-check
 */

import { qs } from "../utils/dom.js";

/** @type {Record<"ar"|"en", Record<string,string>>} */
const DICT = {
  ar: {
    // App / nav
    app_home: "الرئيسية",
    app_tasks: "المهام",
    app_notes: "الملاحظات",
    app_ideas: "الأفكار",
    app_paths: "المسارات",
    app_notifications: "الإشعارات",
    app_settings: "الإعدادات",

    label_current_year: "السنة الحالية",
    label_year_start: "بداية العام",
    label_year_end: "نهاية العام",
    label_next_age: "العمر القادم",
    label_years: "سنة",
    label_birthday: "عيد الميلاد:",
    change_ayah: "تغيير الآية",
    change_quote: "تغيير الاقتباس",

    overview: "نظرة عامة",
    view_all: "عرض الكل",
    notes: "ملاحظات",
    ideas: "أفكار",
    tasks: "مهام",
    paths: "مسارات",
    sessions: "جلسات",
    productivity: "إنتاجية",

    year_stats: "إحصائيات الوقت المتبقي في السنة",
    hours_left: "ساعة متبقية",
    days_left: "يوم متبقي",
    weeks_left: "أسبوع كامل متبقي",
    months_left: "شهر متبقي",

    // Tasks
    tasks_title: "المهام",
    tasks_subtitle: "إدارة المهام اليومية والأسبوعية",
    add_task: "إضافة مهمة جديدة",
    task_title_ph: "عنوان المهمة",
    date: "التاريخ",
    priority: "الأولوية",
    priority_low: "منخفضة",
    priority_medium: "متوسطة",
    priority_high: "عالية",
    add_task_btn: "إضافة المهمة",
    search_tasks_ph: "بحث في المهام...",
    current_tasks: "المهام الحالية",
    filter_all: "الكل",
    filter_active: "غير مكتملة",
    filter_completed: "مكتملة",
    empty_tasks: "لا توجد مهام بعد.",

    // Notes
    notes_title: "الملاحظات",
    notes_subtitle: "سجل ملاحظاتك وأفكارك اليومية",
    add_note: "ملاحظة جديدة",
    note_title_ph: "عنوان الملاحظة",
    note_content_ph: "محتوى الملاحظة...",
    save_note: "حفظ الملاحظة",
    clear: "مسح",
    edit_hint: "أنت في وضع التعديل — اضغط حفظ لتحديث الملاحظة.",
    search_notes_ph: "بحث في الملاحظات...",
    notes_prev: "الملاحظات السابقة",
    newest: "الأحدث",
    oldest: "الأقدم",
    empty_notes: "لا توجد ملاحظات بعد.",

    // Ideas
    ideas_title: "الأفكار",
    ideas_subtitle: "سجل أفكارك الإبداعية والمشاريع المستقبلية",
    add_idea: "فكرة جديدة",
    idea_title_ph: "عنوان الفكرة",
    idea_desc_ph: "وصف الفكرة...",
    save_idea: "حفظ الفكرة",
    search_ideas_ph: "بحث في الأفكار...",
    ideas_list: "أفكارك",
    empty_ideas: "لا توجد أفكار بعد.",

    // Paths
    paths_title: "المسارات",
    paths_subtitle: "مسار تعلمك وتطورك الشخصي والمهني",
    add_path: "مسار جديد",
    path_name_ph: "اسم المسار",
    path_desc_ph: "وصف المسار والأهداف...",
    start_date: "تاريخ البدء",
    end_date: "تاريخ الانتهاء المتوقع",
    progress: "نسبة التقدم",
    status: "الحالة",
    status_active: "جاري",
    status_paused: "متوقف",
    status_completed: "مكتمل",
    add_path_btn: "إضافة المسار",
    search_paths_ph: "بحث في المسارات...",
    paths_list: "مساراتك",
    empty_paths: "لا توجد مسارات بعد.",

    // Modals
    birth_title: "تاريخ الميلاد",
    birth_desc: "أدخل تاريخ ميلادك ليتم حساب عمرك تلقائيًا. يمكنك تعديله لاحقًا.",
    cancel: "إلغاء",
    save: "حفظ",

    notifications: "الإشعارات",
    clear_all: "حذف الكل",

    settings: "الإعدادات",
    appearance: "المظهر",
    light: "فاتح",
    dark: "داكن",
    personal_info: "المعلومات الشخصية",
    name: "الاسم",
    birth_date: "تاريخ الميلاد",
    language: "اللغة",
    updates: "التحديثات",
    auto_refresh: "التحديث التلقائي للآيات والاقتباسات",
    enable_notifications: "تفعيل الإشعارات",
    data: "البيانات",
    export: "تصدير البيانات",
    import: "استيراد البيانات",
    clear_all_data: "حذف جميع البيانات",
    about: "حول التطبيق",
    about_desc: "لوحة التحكم الشخصية للإنتاجية والتتبع",
    version: "الإصدار",

    // Common
    delete: "حذف",
    edit: "تعديل",
    confirm_delete_title: "تأكيد الحذف",
    confirm_delete_msg: "هل أنت متأكد أنك تريد الحذف؟ لا يمكن التراجع.",
    confirm: "تأكيد",
    saved: "تم الحفظ بنجاح",
    deleted: "تم الحذف بنجاح",
    invalid: "يرجى إدخال بيانات صحيحة",
    exported: "تم تصدير البيانات",
    imported: "تم استيراد البيانات",
    cleared: "تم حذف جميع البيانات"
  },

  en: {
    // App / nav
    app_home: "Home",
    app_tasks: "Tasks",
    app_notes: "Notes",
    app_ideas: "Ideas",
    app_paths: "Paths",
    app_notifications: "Notifications",
    app_settings: "Settings",

    label_current_year: "Current year",
    label_year_start: "Year start",
    label_year_end: "Year end",
    label_next_age: "Next age",
    label_years: "years",
    label_birthday: "Birthday:",
    change_ayah: "Change Ayah",
    change_quote: "Change Quote",

    overview: "Overview",
    view_all: "View all",
    notes: "Notes",
    ideas: "Ideas",
    tasks: "Tasks",
    paths: "Paths",
    sessions: "Sessions",
    productivity: "Productivity",

    year_stats: "Remaining time this year",
    hours_left: "hours left",
    days_left: "days left",
    weeks_left: "full weeks left",
    months_left: "months left",

    // Tasks
    tasks_title: "Tasks",
    tasks_subtitle: "Manage daily & weekly tasks",
    add_task: "Add a new task",
    task_title_ph: "Task title",
    date: "Date",
    priority: "Priority",
    priority_low: "Low",
    priority_medium: "Medium",
    priority_high: "High",
    add_task_btn: "Add task",
    search_tasks_ph: "Search tasks...",
    current_tasks: "Current tasks",
    filter_all: "All",
    filter_active: "Active",
    filter_completed: "Completed",
    empty_tasks: "No tasks yet.",

    // Notes
    notes_title: "Notes",
    notes_subtitle: "Capture your daily notes and thoughts",
    add_note: "New note",
    note_title_ph: "Note title",
    note_content_ph: "Note content...",
    save_note: "Save note",
    clear: "Clear",
    edit_hint: "Editing mode — click Save to update the note.",
    search_notes_ph: "Search notes...",
    notes_prev: "Previous notes",
    newest: "Newest",
    oldest: "Oldest",
    empty_notes: "No notes yet.",

    // Ideas
    ideas_title: "Ideas",
    ideas_subtitle: "Capture creative ideas and future projects",
    add_idea: "New idea",
    idea_title_ph: "Idea title",
    idea_desc_ph: "Idea description...",
    save_idea: "Save idea",
    search_ideas_ph: "Search ideas...",
    ideas_list: "Your ideas",
    empty_ideas: "No ideas yet.",

    // Paths
    paths_title: "Paths",
    paths_subtitle: "Track your personal and professional growth",
    add_path: "New path",
    path_name_ph: "Path name",
    path_desc_ph: "Description & goals...",
    start_date: "Start date",
    end_date: "Expected end date",
    progress: "Progress",
    status: "Status",
    status_active: "Active",
    status_paused: "Paused",
    status_completed: "Completed",
    add_path_btn: "Add path",
    search_paths_ph: "Search paths...",
    paths_list: "Your paths",
    empty_paths: "No paths yet.",

    // Modals
    birth_title: "Birth date",
    birth_desc: "Enter your birth date to calculate your age automatically. You can change it later.",
    cancel: "Cancel",
    save: "Save",

    notifications: "Notifications",
    clear_all: "Clear all",

    settings: "Settings",
    appearance: "Appearance",
    light: "Light",
    dark: "Dark",
    personal_info: "Personal info",
    name: "Name",
    birth_date: "Birth date",
    language: "Language",
    updates: "Updates",
    auto_refresh: "Auto refresh ayah & quote",
    enable_notifications: "Enable notifications",
    data: "Data",
    export: "Export data",
    import: "Import data",
    clear_all_data: "Clear all data",
    about: "About",
    about_desc: "Personal productivity dashboard",
    version: "Version",

    // Common
    delete: "Delete",
    edit: "Edit",
    confirm_delete_title: "Confirm deletion",
    confirm_delete_msg: "Are you sure you want to delete? This cannot be undone.",
    confirm: "Confirm",
    saved: "Saved successfully",
    deleted: "Deleted successfully",
    invalid: "Please enter valid data",
    exported: "Data exported",
    imported: "Data imported",
    cleared: "All data cleared"
  }
};

/**
 * Translate helper.
 * @param {"ar"|"en"} lang
 * @param {string} key
 * @returns {string}
 */
export function t(lang, key) {
  return DICT[lang]?.[key] ?? DICT.ar[key] ?? key;
}

/**
 * Apply translations to static UI elements based on ids.
 * @param {"ar"|"en"} lang
 */
export function applyI18n(lang) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "en" ? "ltr" : "rtl";

  // Text content
  const textMap = {
    // nav
    navHome: "app_home",
    navTasks: "app_tasks",
    navNotes: "app_notes",
    navIdeas: "app_ideas",
    navPaths: "app_paths",

    labelCurrentYear: "label_current_year",
    labelYearStart: "label_year_start",
    labelYearEnd: "label_year_end",
    labelNextAge: "label_next_age",
    labelYears: "label_years",
    labelBirthday: "label_birthday",
    labelChangeAyah: "change_ayah",
    labelChangeQuote: "change_quote",

    labelOverview: "overview",
    labelViewAll: "view_all",
    labelNotes: "notes",
    labelIdeas: "ideas",
    labelTasks: "tasks",
    labelPaths: "paths",
    labelSessions: "sessions",
    labelProductivity: "productivity",

    labelYearStats: "year_stats",
    labelHoursLeft: "hours_left",
    labelDaysLeft: "days_left",
    labelWeeksLeft: "weeks_left",
    labelMonthsLeft: "months_left",

    tasksTitle: "tasks_title",
    tasksSubtitle: "tasks_subtitle",
    addTaskTitle: "add_task",
    labelTaskDate: "date",
    labelTaskPriority: "priority",
    priorityLow: "priority_low",
    priorityMedium: "priority_medium",
    priorityHigh: "priority_high",
    addTaskBtn: "add_task_btn",
    tasksCurrentTitle: "current_tasks",
    tasksFilterAll: "filter_all",
    tasksFilterActive: "filter_active",
    tasksFilterCompleted: "filter_completed",

    notesTitle: "notes_title",
    notesSubtitle: "notes_subtitle",
    addNoteTitle: "add_note",
    saveNoteBtn: "save_note",
    clearNoteBtn: "clear",
    noteEditHint: "edit_hint",
    notesPrevTitle: "notes_prev",

    ideasTitle: "ideas_title",
    ideasSubtitle: "ideas_subtitle",
    addIdeaTitle: "add_idea",
    saveIdeaBtn: "save_idea",
    ideasListTitle: "ideas_list",

    pathsTitle: "paths_title",
    pathsSubtitle: "paths_subtitle",
    addPathTitle: "add_path",
    labelPathStart: "start_date",
    labelPathEnd: "end_date",
    labelPathProgress: "progress",
    labelPathStatus: "status",
    savePathBtn: "add_path_btn",
    pathsListTitle: "paths_list",

    // modals
    birthModalTitle: "birth_title",
    birthModalDesc: "birth_desc",
    birthCancelBtn: "cancel",
    birthSaveBtn: "save",

    notificationsTitle: "notifications",
    clearNotificationsBtn: "clear_all",

    settingsTitle: "settings",
    settingsAppearanceTitle: "appearance",
    labelLightMode: "light",
    labelDarkMode: "dark",
    settingsPersonalTitle: "personal_info",
    labelUserName: "name",
    labelBirthDate: "birth_date",
    labelLanguage: "language",
    settingsUpdatesTitle: "updates",
    labelAutoRefresh: "auto_refresh",
    labelEnableNotifications: "enable_notifications",
    settingsDataTitle: "data",
    labelExport: "export",
    labelImport: "import",
    labelClearAll: "clear_all_data",
    settingsAboutTitle: "about",
    aboutDesc: "about_desc",
    labelVersion: "version"
  };

  for (const [id, key] of Object.entries(textMap)) {
    const el = qs(`#${id}`);
    if (el) el.textContent = t(lang, key);
  }

  // Placeholders
  const phMap = {
    taskTitle: "task_title_ph",
    tasksSearch: "search_tasks_ph",
    noteTitle: "note_title_ph",
    noteContent: "note_content_ph",
    notesSearch: "search_notes_ph",
    ideaTitle: "idea_title_ph",
    ideaDescription: "idea_desc_ph",
    ideasSearch: "search_ideas_ph",
    pathName: "path_name_ph",
    pathDescription: "path_desc_ph",
    pathsSearch: "search_paths_ph"
  };

  for (const [id, key] of Object.entries(phMap)) {
    const el = /** @type {HTMLInputElement|HTMLTextAreaElement|null} */ (qs(`#${id}`));
    if (el) el.placeholder = t(lang, key);
  }

  // Notes sort options
  const newest = qs("#notesSort option[value='newest']");
  const oldest = qs("#notesSort option[value='oldest']");
  if (newest) newest.textContent = t(lang, "newest");
  if (oldest) oldest.textContent = t(lang, "oldest");

  // Path status options
  const stA = qs("#pathStatus option[value='active']");
  const stP = qs("#pathStatus option[value='paused']");
  const stC = qs("#pathStatus option[value='completed']");
  if (stA) stA.textContent = t(lang, "status_active");
  if (stP) stP.textContent = t(lang, "status_paused");
  if (stC) stC.textContent = t(lang, "status_completed");
}
