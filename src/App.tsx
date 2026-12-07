import { useCallback, useEffect, useState } from "react";
import type { AppData, Subject } from "./types";
import { loadData, saveData } from "./storage";
import { useCloud } from "./cloud";
import AuthPage from "./components/AuthPage";
import Progress from "./components/Progress";
import SubjectView from "./components/SubjectView";
import Subjects from "./components/Subjects";
import Today from "./components/Today";

type Page = "today" | "subjects" | "progress";
type Theme = "system" | "light" | "dark";

const THEME_KEY = "study_planner_theme";

function readTheme(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === "light" || t === "dark") return t;
  } catch {
    /* ignore */
  }
  return "system";
}

export default function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [page, setPage] = useState<Page>("today");
  const [openId, setOpenId] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => saveData(data), [data]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    try {
      if (theme === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), []);
  const replace = useCallback((d: AppData) => setData(d), []);
  const cloud = useCloud(data, replace);

  const setSubject = (next: Subject) => update((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === next.id ? next : s)) }));
  const open = data.subjects.find((s) => s.id === openId) ?? null;

  function go(p: Page) {
    setPage(p);
    setOpenId(null);
  }

  // The first page is always the login page.
  if (!cloud.loggedIn) return <AuthPage onLogin={cloud.login} onRegister={cloud.register} />;

  const statusText =
    cloud.status === "saving"
      ? "Saving to your account..."
      : cloud.status === "error"
        ? "Could not reach your account. Changes are saved on this device."
        : "Saved to your account";

  const nextTheme: Record<Theme, Theme> = { system: "dark", dark: "light", light: "system" };

  return (
    <>
      <header className="topbar">
        <strong className="brand">Study Planner</strong>
        <nav aria-label="Main">
          {(["today", "subjects", "progress"] as const).map((p) => (
            <button key={p} type="button" className={page === p ? "tab active" : "tab"} aria-current={page === p ? "page" : undefined} onClick={() => go(p)}>
              {p === "today" ? "Today" : p === "subjects" ? "Subjects" : "Progress"}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button type="button" onClick={() => setTheme(nextTheme[theme])} title="Change theme">
            Theme: {theme}
          </button>
          <button type="button" onClick={() => void cloud.logout()}>
            Log out{cloud.user ? ` (${cloud.user.name})` : ""}
          </button>
        </div>
      </header>

      <main className="page">
        <p className="hint status">{statusText}</p>
        {page === "today" && <Today data={data} onUpdate={update} onOpenSubjects={() => go("subjects")} />}
        {page === "progress" && <Progress data={data} />}
        {page === "subjects" &&
          (open ? (
            <SubjectView
              subject={open}
              onBack={() => setOpenId(null)}
              onChange={setSubject}
              onDelete={() => {
                update((d) => ({ ...d, subjects: d.subjects.filter((s) => s.id !== open.id) }));
                setOpenId(null);
              }}
            />
          ) : (
            <Subjects subjects={data.subjects} onAdd={(s) => update((d) => ({ ...d, subjects: [...d.subjects, s] }))} onOpen={setOpenId} />
          ))}
      </main>
    </>
  );
}