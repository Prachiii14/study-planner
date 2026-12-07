import type { AppData, Resource, Subject, Topic } from "./types";
import { DEFAULT_MINUTES } from "./types";

const KEY = "study_planner_data_v2";
const OLD_KEY = "study_planner_subjects_v1";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const pad = (n: number) => String(n).padStart(2, "0");

/** Today's date in the user's own time zone, as YYYY-MM-DD. */
export function todayIso(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return todayIso(new Date(y, m - 1, d + n));
}

export function daysUntil(date: string, today: string = todayIso()): number | null {
  if (!DATE_RE.test(date)) return null;
  const [y, m, d] = date.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(ty, tm - 1, td).getTime()) / 86_400_000);
}

/** Only http(s) links are allowed, so a saved link can never run script. */
export function safeUrl(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function isYouTube(url: string): boolean {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    return h === "youtube.com" || h === "m.youtube.com" || h === "youtu.be";
  } catch {
    return false;
  }
}

export function emptyData(): AppData {
  return { subjects: [], settings: { hoursPerDay: 2 }, focusDays: [] };
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function normTopic(raw: unknown): Topic | null {
  if (!isObj(raw)) return null;
  const title = str(raw.title, 120);
  if (!title) return null;
  const done = raw.done === true;
  const doneAt = typeof raw.doneAt === "string" && DATE_RE.test(raw.doneAt) ? raw.doneAt : "";
  return {
    id: str(raw.id, 40) || newId(),
    title,
    done,
    notes: typeof raw.notes === "string" ? raw.notes.slice(0, 5000) : "",
    doneAt: done ? doneAt : "",
    minutes: Math.round(num(raw.minutes, 5, 240, DEFAULT_MINUTES)),
  };
}

function normResource(raw: unknown): Resource | null {
  if (!isObj(raw) || typeof raw.url !== "string") return null;
  const url = safeUrl(raw.url);
  if (!url) return null;
  return {
    id: str(raw.id, 40) || newId(),
    title: str(raw.title, 120) || url,
    url,
    teacher: str(raw.teacher, 80),
    kind: raw.kind === "paid" ? "paid" : "free",
    note: str(raw.note, 300),
  };
}

function normSubject(raw: unknown): Subject | null {
  if (!isObj(raw)) return null;
  const name = str(raw.name, 60);
  if (!name) return null;
  const topics = Array.isArray(raw.topics) ? raw.topics.map(normTopic).filter((t): t is Topic => t !== null) : [];
  const resources = Array.isArray(raw.resources) ? raw.resources.map(normResource).filter((r): r is Resource => r !== null) : [];
  return {
    id: str(raw.id, 40) || newId(),
    name,
    examDate: typeof raw.examDate === "string" && DATE_RE.test(raw.examDate) ? raw.examDate : "",
    topics: topics.slice(0, 500),
    resources: resources.slice(0, 200),
  };
}

/** Make any saved or downloaded data safe to use. Also reads the older format (a plain list of subjects). */
export function normalizeData(raw: unknown): AppData {
  const obj = isObj(raw) ? raw : {};
  const list = Array.isArray(raw) ? raw : Array.isArray(obj.subjects) ? obj.subjects : [];
  const subjects = list.map(normSubject).filter((s): s is Subject => s !== null).slice(0, 50);
  const settings = isObj(obj.settings) ? obj.settings : {};
  const focus = Array.isArray(obj.focusDays) ? obj.focusDays.filter((d): d is string => typeof d === "string" && DATE_RE.test(d)) : [];
  return {
    subjects,
    settings: { hoursPerDay: Math.round(num(settings.hoursPerDay, 0.5, 12, 2) * 2) / 2 },
    focusDays: [...new Set(focus)].sort().slice(-400),
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
    return raw ? normalizeData(JSON.parse(raw)) : emptyData();
  } catch {
    return emptyData(); // blocked or corrupt storage: start empty
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked: ignore */
  }
}

export function clearLocalData(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
  } catch {
    /* ignore */
  }
}