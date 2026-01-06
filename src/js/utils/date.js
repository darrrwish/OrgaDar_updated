/**
 * @file date.js
 * @ts-check
 */

import { clamp } from "./validation.js";

/**
 * @returns {string} YYYY-MM-DD
 */
export function todayISO() {
  return new Date().toISOString().split("T")[0];
}

/**
 * @param {Date} date
 * @param {"ar"|"en"} lang
 * @returns {string}
 */
export function formatHeaderDate(date, lang) {
  const locale = lang === "en" ? "en-US" : "ar-SA";
  const options = /** @type {const} */ ({ weekday: "long", year: "numeric", month: "long", day: "numeric" });
  return date.toLocaleDateString(locale, options);
}

/**
 * Date label (today/tomorrow/otherwise).
 * @param {string} isoDate
 * @param {"ar"|"en"} lang
 * @returns {string}
 */
export function formatDueDateLabel(isoDate, lang) {
  const date = new Date(isoDate);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const sameDay = (a, b) => a.toDateString() === b.toDateString();

  if (sameDay(date, today)) return lang === "en" ? "Today" : "اليوم";
  if (sameDay(date, tomorrow)) return lang === "en" ? "Tomorrow" : "غداً";

  const locale = lang === "en" ? "en-US" : "ar-SA";
  return date.toLocaleDateString(locale);
}

/**
 * @param {string} iso
 * @param {"ar"|"en"} lang
 * @returns {string}
 */
export function formatBirthdayText(iso, lang) {
  const d = new Date(iso);
  const locale = lang === "en" ? "en-US" : "ar-SA";
  const options = /** @type {const} */ ({ day: "numeric", month: "long" });
  return d.toLocaleDateString(locale, options);
}

/**
 * @param {string} isoDateTime
 * @param {"ar"|"en"} lang
 * @returns {string}
 */
export function formatRelativeTime(isoDateTime, lang) {
  const date = new Date(isoDateTime);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  const rtf = typeof Intl !== "undefined" && Intl.RelativeTimeFormat
    ? new Intl.RelativeTimeFormat(lang === "en" ? "en" : "ar", { numeric: "auto" })
    : null;

  if (diffSeconds < 10) return lang === "en" ? "now" : "الآن";
  if (diffMinutes < 60) return rtf ? rtf.format(-diffMinutes, "minute") : fallbackRelative(diffMinutes, "minute", lang);
  if (diffHours < 24) return rtf ? rtf.format(-diffHours, "hour") : fallbackRelative(diffHours, "hour", lang);
  if (diffDays < 7) return rtf ? rtf.format(-diffDays, "day") : fallbackRelative(diffDays, "day", lang);

  const locale = lang === "en" ? "en-US" : "ar-SA";
  return date.toLocaleDateString(locale);
}

/**
 * Basic fallback in case Intl.RelativeTimeFormat isn't available.
 * @param {number} n
 * @param {"minute"|"hour"|"day"} unit
 * @param {"ar"|"en"} lang
 */
function fallbackRelative(n, unit, lang) {
  if (lang === "en") return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  const unitMap = { minute: "دقيقة", hour: "ساعة", day: "يوم" };
  return `منذ ${n} ${unitMap[unit]}`;
}

/**
 * Calculate age and days to next birthday.
 * @param {string} birthISO
 * @returns {{age:number,nextAge:number,daysToNext:number,nextBirthday:Date}}
 */
export function calcAge(birthISO) {
  const now = new Date();
  const birth = new Date(birthISO);

  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age--;

  const nextBirthday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
  if (nextBirthday <= now) nextBirthday.setFullYear(now.getFullYear() + 1);

  const diffTime = nextBirthday.getTime() - now.getTime();
  const daysToNext = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return { age, nextAge: age + 1, daysToNext, nextBirthday };
}

/**
 * Year progress between last birthday and next birthday.
 * @param {string} birthISO
 * @returns {{progressPercent:number, markerLeftPercent:number}}
 */
export function calcBirthdayYearProgress(birthISO) {
  const now = new Date();
  const birth = new Date(birthISO);

  let lastBirthday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
  if (lastBirthday > now) lastBirthday.setFullYear(lastBirthday.getFullYear() - 1);

  const nextBirthday = new Date(lastBirthday.getFullYear() + 1, birth.getMonth(), birth.getDate());

  const total = nextBirthday.getTime() - lastBirthday.getTime();
  const elapsed = now.getTime() - lastBirthday.getTime();

  const progress = clamp((elapsed / total) * 100, 0, 100);
  const markerLeftPercent = clamp(100 - progress, 0, 100);

  return { progressPercent: progress, markerLeftPercent };
}

/**
 * Calculate remaining time until end of year.
 * @param {Date} now
 */
export function yearEndStats(now = new Date()) {
  const year = now.getFullYear();
  const yearEnd = new Date(year, 11, 31, 23, 59, 59);

  const timeLeftMs = yearEnd.getTime() - now.getTime();
  const hoursLeft = Math.max(0, Math.floor(timeLeftMs / (1000 * 60 * 60)));
  const daysLeft = Math.max(0, Math.floor(timeLeftMs / (1000 * 60 * 60 * 24)));
  const weeksLeft = Math.max(0, Math.floor(daysLeft / 7));
  const monthsLeft = Math.max(0, 12 - now.getMonth() - 1);

  return { hoursLeft, daysLeft, weeksLeft, monthsLeft };
}
