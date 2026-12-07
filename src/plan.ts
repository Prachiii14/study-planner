import type { Subject } from "./types";
import { addDays, daysUntil, todayIso } from "./storage";

export interface PlanItem {
  subjectId: string;
  subjectName: string;
  topicId: string;
  title: string;
  minutes: number;
  examInDays: number | null;
}

export interface Plan {
  items: PlanItem[];
  totalMinutes: number;
  budget: number;
  warning: string | null;
  passed: string[]; // subjects whose exam date has gone but still have topics left
}

const NO_DATE_DAYS = 30; // a subject without an exam date is treated as 30 days away

/** Pick today's topics: earlier exams first, and enough per day to finish before each exam. */
export function buildPlan(subjects: Subject[], budget: number, today: string = todayIso()): Plan {
  const passed: string[] = [];
  const active = subjects
    .map((s) => {
      const remaining = s.topics.filter((t) => !t.done);
      const d = daysUntil(s.examDate, today);
      return { s, remaining, d, days: Math.max(d ?? NO_DATE_DAYS, 1) };
    })
    .filter((x) => {
      if (x.remaining.length === 0) return false;
      if (x.d !== null && x.d < 0) {
        passed.push(x.s.name);
        return false;
      }
      return true;
    })
    .sort((a, b) => a.days - b.days || b.remaining.length - a.remaining.length);

  const items: PlanItem[] = [];
  const picked = new Set<string>();
  let used = 0;

  const add = (x: (typeof active)[number], topicIndex: number): boolean => {
    const t = x.remaining[topicIndex];
    if (!t || picked.has(t.id)) return false;
    if (items.length > 0 && used + t.minutes > budget) return false;
    picked.add(t.id);
    used += t.minutes;
    items.push({ subjectId: x.s.id, subjectName: x.s.name, topicId: t.id, title: t.title, minutes: t.minutes, examInDays: x.d });
    return true;
  };

  // Pass 1: what each subject needs today to finish before its exam.
  for (const x of active) {
    const quota = Math.ceil(x.remaining.length / x.days);
    for (let i = 0; i < quota; i++) if (!add(x, i)) break;
  }
  // Pass 2: spend any time that is left, earliest exam first.
  let progressed = true;
  while (progressed && used < budget) {
    progressed = false;
    for (const x of active) {
      const next = x.remaining.findIndex((t) => !picked.has(t.id));
      if (next !== -1 && add(x, next)) progressed = true;
    }
  }

  const need = active
    .filter((x) => x.d !== null)
    .reduce((sum, x) => sum + x.remaining.reduce((m, t) => m + t.minutes, 0) / x.days, 0);
  const warning =
    need > budget
      ? `To finish everything before your exams you need about ${Math.ceil(need / 15) * 15} minutes a day. You planned ${budget}. Try adding time.`
      : null;

  // Keep the list grouped by subject, in exam order.
  const order = new Map(active.map((x, i) => [x.s.id, i]));
  items.sort((a, b) => (order.get(a.subjectId) ?? 0) - (order.get(b.subjectId) ?? 0));

  return { items, totalMinutes: used, budget, warning, passed };
}

export function reminders(subjects: Subject[], today: string = todayIso()): string[] {
  const out: { d: number; text: string }[] = [];
  for (const s of subjects) {
    const d = daysUntil(s.examDate, today);
    const left = s.topics.filter((t) => !t.done).length;
    if (d === null || d < 0 || d > 7 || left === 0) continue;
    const when = d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`;
    out.push({ d, text: `${s.name}: exam ${when}, ${left} topic${left === 1 ? "" : "s"} left` });
  }
  return out.sort((a, b) => a.d - b.d).map((o) => o.text);
}

/** Every day on which something was studied: a topic finished or a focus session done. */
export function studyDays(subjects: Subject[], focusDays: string[]): Set<string> {
  const days = new Set(focusDays);
  for (const s of subjects) for (const t of s.topics) if (t.done && t.doneAt) days.add(t.doneAt);
  return days;
}

/** Days in a row up to today. If today has no study yet, yesterday still keeps the streak alive. */
export function currentStreak(days: Set<string>, today: string = todayIso()): number {
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function bestStreak(days: Set<string>): number {
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export interface DayCount {
  date: string;
  label: string;
  count: number;
}

/** Topics finished on each of the last 7 days, oldest first. */
export function weekCounts(subjects: Subject[], today: string = todayIso()): DayCount[] {
  const counts = new Map<string, number>();
  for (const s of subjects) for (const t of s.topics) if (t.done && t.doneAt) counts.set(t.doneAt, (counts.get(t.doneAt) ?? 0) + 1);
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const [y, m, d] = date.split("-").map(Number);
    return { date, label: names[new Date(y, m - 1, d).getDay()], count: counts.get(date) ?? 0 };
  });
}