import { useMemo } from "react";
import type { AppData } from "../types";
import { bestStreak, currentStreak, studyDays, weekCounts } from "../plan";
import { daysUntil } from "../storage";

export default function Progress({ data }: { data: AppData }) {
  const days = useMemo(() => studyDays(data.subjects, data.focusDays), [data]);
  const week = useMemo(() => weekCounts(data.subjects), [data.subjects]);
  const streak = currentStreak(days);
  const best = bestStreak(days);
  const total = data.subjects.reduce((n, s) => n + s.topics.length, 0);
  const done = data.subjects.reduce((n, s) => n + s.topics.filter((t) => t.done).length, 0);
  const weekTotal = week.reduce((n, d) => n + d.count, 0);
  const max = Math.max(1, ...week.map((d) => d.count));

  return (
    <div>
      <h1>Progress</h1>
      <div className="stats">
        <div className="stat">
          <strong>{streak}</strong>
          <span className="muted">day streak</span>
        </div>
        <div className="stat">
          <strong>{best}</strong>
          <span className="muted">best streak</span>
        </div>
        <div className="stat">
          <strong>
            {done}/{total}
          </strong>
          <span className="muted">topics done</span>
        </div>
      </div>

      <h2>This week: {weekTotal} topic{weekTotal === 1 ? "" : "s"} done</h2>
      <div className="chart" role="img" aria-label={`Topics finished in the last 7 days: ${week.map((d) => `${d.label} ${d.count}`).join(", ")}`}>
        {week.map((d) => (
          <div key={d.date} className="bar-col">
            <span className="bar-num">{d.count}</span>
            <div className="bar" style={{ height: `${(d.count / max) * 100}%` }} />
            <span className="muted">{d.label}</span>
          </div>
        ))}
      </div>

      <h2>By subject</h2>
      {data.subjects.length === 0 ? (
        <p className="muted empty">Add a subject to see progress here.</p>
      ) : (
        <ul className="list">
          {data.subjects.map((s) => {
            const d = s.topics.filter((t) => t.done).length;
            const pct = s.topics.length ? Math.round((d / s.topics.length) * 100) : 0;
            const left = daysUntil(s.examDate);
            return (
              <li key={s.id}>
                <div className="grow">
                  <div className="head tight">
                    <strong>{s.name}</strong>
                    <span className="muted">
                      {d}/{s.topics.length} topics{left !== null && left >= 0 ? `, exam in ${left} day${left === 1 ? "" : "s"}` : ""}
                    </span>
                  </div>
                  <div className="progress" aria-label={`${pct}% done`}>
                    <div style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}