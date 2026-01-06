/**
 * @file birth.js
 * @ts-check
 */

import { Modal } from "./modals.js";
import { qs, setText } from "../utils/dom.js";
import { calcAge, calcBirthdayYearProgress, formatBirthdayText } from "../utils/date.js";
import { t } from "./i18n.js";

/**
 * @param {{store: import("../store/store.js").Store, toast: import("./toast.js").Toast}} deps
 */
export function setupBirth(deps) {
  const { store, toast } = deps;

  const ageCard = qs("#ageCard");
  const birthModalEl = /** @type {HTMLElement|null} */ (qs("#birthModal"));
  if (!birthModalEl) return;

  const modal = new Modal(birthModalEl, { initialFocus: "#birthInput" });

  const birthInput = /** @type {HTMLInputElement|null} */ (qs("#birthInput"));
  const closeBtn = qs("#birthCloseBtn");
  const cancelBtn = qs("#birthCancelBtn");
  const saveBtn = qs("#birthSaveBtn");
  const openFromSettings = qs("#openBirthFromSettings");

  const currentYearEl = qs("#currentYear");
  const remainingDaysEl = qs("#remainingDays");
  const progressBarEl = /** @type {HTMLElement|null} */ (qs("#progressBar"));
  const progressMarkerEl = /** @type {HTMLElement|null} */ (qs("#progressMarker"));
  const nextAgeEl = qs("#nextAge");
  const birthdayTextEl = qs("#birthdayText");
  const birthSummaryEl = qs("#birthDateSummary");

  function open() {
    const { user } = store.getState();
    const max = new Date().toISOString().split("T")[0];
    if (birthInput) {
      birthInput.max = max;
      birthInput.value = user.birthDate ?? "";
    }
    modal.open();
  }

  function close() {
    modal.close();
  }

  async function save() {
    const value = birthInput?.value?.trim() ?? "";
    const max = new Date().toISOString().split("T")[0];
    if (!value) {
      toast.show(t(store.getState().settings.language, "invalid"), "error");
      return;
    }
    if (value > max) {
      toast.show(t(store.getState().settings.language, "invalid"), "error");
      return;
    }

    store.dispatch({ type: "USER_UPDATE", payload: { birthDate: value } });
    toast.show(t(store.getState().settings.language, "saved"), "success");
    close();
  }

  closeBtn?.addEventListener("click", close);
  cancelBtn?.addEventListener("click", close);
  saveBtn?.addEventListener("click", save);

  ageCard?.addEventListener("click", open);
  ageCard?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });

  openFromSettings?.addEventListener("click", open);

  // Re-render when state changes
  const render = () => {
    const state = store.getState();
    const lang = state.settings.language;

    if (!state.user.birthDate) {
      setText(currentYearEl, "--");
      setText(nextAgeEl, "--");
      setText(remainingDaysEl, lang === "en" ? "Add birth date" : "اضف تاريخ ميلادك");
      setText(birthdayTextEl, "--");
      if (birthSummaryEl) birthSummaryEl.textContent = "—";
      if (progressBarEl) progressBarEl.style.width = "0%";
      if (progressMarkerEl) progressMarkerEl.style.left = "100%";
      return;
    }

    const { age, nextAge, daysToNext } = calcAge(state.user.birthDate);
    const { progressPercent, markerLeftPercent } = calcBirthdayYearProgress(state.user.birthDate);

    setText(currentYearEl, String(age));
    setText(nextAgeEl, String(nextAge));
    setText(remainingDaysEl, lang === "en" ? `${daysToNext} days left` : `تبقى ${daysToNext} يوماً`);
    setText(birthdayTextEl, formatBirthdayText(state.user.birthDate, lang));
    if (birthSummaryEl) birthSummaryEl.textContent = state.user.birthDate;

    if (progressBarEl) progressBarEl.style.width = `${progressPercent.toFixed(2)}%`;
    if (progressMarkerEl) progressMarkerEl.style.left = `${markerLeftPercent.toFixed(2)}%`;
  };

  render();
  store.subscribe(render);

  return { open, close };
}
