/**
 * @file overview.js
 * @ts-check
 */

import { qs } from "../utils/dom.js";
import { yearEndStats } from "../utils/date.js";

/**
 * @param {{store: import("../store/store.js").Store}} deps
 */
export function setupOverview(deps) {
  const { store } = deps;

  const elNotes = qs("#overviewNotesCount");
  const elIdeas = qs("#overviewIdeasCount");
  const elTasks = qs("#overviewTasksCount");
  const elPaths = qs("#overviewPathsCount");
  const elSessions = qs("#overviewSessionsCount");
  const elProd = qs("#overviewProductivity");

  const hoursLeftEl = qs("#hoursLeftYear");
  const daysLeftEl = qs("#daysLeftYear");
  const weeksLeftEl = qs("#weeksLeftYear");
  const monthsLeftEl = qs("#monthsLeftYear");

  const render = () => {
    const { notes, ideas, tasks, paths } = store.getState();

    if (elNotes) elNotes.textContent = String(notes.length);
    if (elIdeas) elIdeas.textContent = String(ideas.length);
    if (elTasks) elTasks.textContent = String(tasks.length);
    if (elPaths) elPaths.textContent = String(paths.length);

    // Sessions: not implemented in this refactor, keep 0 for now
    if (elSessions) elSessions.textContent = "0";

    const completed = tasks.filter((t) => t.completed).length;
    const prod = tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);
    if (elProd) elProd.textContent = `${prod}%`;

    const { hoursLeft, daysLeft, weeksLeft, monthsLeft } = yearEndStats(new Date());
    if (hoursLeftEl) hoursLeftEl.textContent = String(hoursLeft);
    if (daysLeftEl) daysLeftEl.textContent = String(daysLeft);
    if (weeksLeftEl) weeksLeftEl.textContent = String(weeksLeft);
    if (monthsLeftEl) monthsLeftEl.textContent = String(monthsLeft);
  };

  render();
  store.subscribe(render);

  return { render };
}
