import { useMemo } from "react";
import type { AppData } from "../types";
import { buildPlan, reminders } from "../plan";
import { todayIso } from "../storage";
import Pomodoro from "./Pomodoro";

interface Props {
  data: AppData;
  onUpdate: (fn: (d: AppData) => AppData) => void;
  onOpenSubjects: () => void;
}

const HOURS = [1, 1.5, 2, 3, 4, 5, 6];

function examText(days: number | null): string {
  if (days === null) return "";
  if (days === 0) return "exam today";
  return `exam in ${days} day${days === 1 ? "" : "s"}`;
}

export default function Today({ data, onUpdate, onOpenSubjects }: Props) {
  const today = todayIso();
  const budget = Math.round(data.settings.hoursPerDay * 60);
  const plan = useMemo(() => buildPlan(data.subjects, budget), [data.subjects, budget]);
  const banners = useMemo(() => reminders(data.subjects), [data.subjects]);
  const doneToday = data.subjects.flatMap((s) =>
    s.topics.filter((t) => t.done && t.doneAt === today).map((t) => ({ subjectId: s.id, subjectName: s.name, topic: t })),
  );

  function toggle(subjectId: string, topicId: string) {
    const stamp = todayIso();
    onUpdate((d) => ({
      ...d,
      subjects: d.subjects.map((s) =>
        s.id !== subjectId
          ? s
          : {
              ...s,
              topics: s.topics.map((t) => (t.id !== topicId ? t : t.done ? { ...t, done: false, doneAt: "" } : { ...t, done: true, doneAt: stamp })),
            },
      ),
    }));
  }

  function focusDone() {
    const stamp = todayIso();
    onUpdate((d) => (d.focusDays.includes(stamp) ? d : { ...d, focusDays: [...d.focusDays, stamp] }));
  }

  const hourOptions = HOURS.includes(data.settings.hoursPerDay) ? HOURS : [...HOURS, data.settings.hoursPerDay].sort((a, b) => a - b);
  const hasTopics = data.subjects.some((s) => s.topics.length > 0);

  return (
    <div className="today">
      {banners.length > 0 && (
        <div className="banner" role="status">
          <strong>Exam reminders</strong>
          <ul>
            {banners.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="head">
        <h1>Today</h1>
        <label className="inline">
          I can study
          <select
            value={data.settings.hoursPerDay}
            onChange={(e) => onUpdate((d) => ({ ...d, settings: { ...d.settings, hoursPerDay: Number(e.target.value) } }))}
          >
            {hourOptions.map((h) => (
              <option key={h} value={h}>
                {h} hour{h === 1 ? "" : "s"}
              </option>
            ))}
          </select>
          a day
        </label>
      </div>

      {plan.warning && (
        <p className="warn" role="status">
          {plan.warning}
        </p>
      )}
      {plan.passed.length > 0 && <p className="muted">Exam date has passed for: {plan.passed.join(", ")}. Change the date or delete the subject.</p>}

      {!hasTopics ? (
        <div className="empty-card">
          <p>No topics yet, so there is nothing to plan.</p>
          <button type="button" className="primary" onClick={onOpenSubjects}>
            Add a subject and topics
          </button>
        </div>
      ) : plan.items.length === 0 && doneToday.length === 0 ? (
        <p className="muted empty">All topics are done. Add more topics or enjoy the break.</p>
      ) : (
        <>
          {plan.items.length > 0 && (
            <>
              <p className="muted">
                About {plan.totalMinutes} of your {budget} minutes planned.
              </p>
              <ul className="list">
                {plan.items.map((it) => (
                  <li key={it.topicId}>
                    <label className="inline grow">
                      <input type="checkbox" checked={false} onChange={() => toggle(it.subjectId, it.topicId)} />
                      <span>
                        {it.title}
                        <span className="meta">
                          <span className="badge">{it.subjectName}</span>
                          <span className="muted">{it.minutes} min</span>
                          {it.examInDays !== null && <span className="muted">{examText(it.examInDays)}</span>}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          {doneToday.length > 0 && (
            <>
              <h2>Done today</h2>
              <ul className="list">
                {doneToday.map(({ subjectId, subjectName, topic }) => (
                  <li key={topic.id} className="done">
                    <label className="inline grow">
                      <input type="checkbox" checked onChange={() => toggle(subjectId, topic.id)} />
                      <span>
                        {topic.title} <span className="badge">{subjectName}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <h2>Focus timer</h2>
      <Pomodoro onFocusDone={focusDone} />
    </div>
  );
}