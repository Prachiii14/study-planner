import { useState } from "react";
import type { Subject } from "../types";
import { DEFAULT_MINUTES } from "../types";
import type { TopicIdea } from "../api";
import { newId, todayIso } from "../storage";
import PracticeQuestions from "./PracticeQuestions";
import TopicSuggestions from "./TopicSuggestions";

interface Props {
  subject: Subject;
  onChange: (s: Subject) => void;
}

const MINUTE_OPTIONS = [15, 30, 45, 60, 90, 120];

export default function TopicsTab({ subject, onChange }: Props) {
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [panel, setPanel] = useState<{ id: string; kind: "practice" | "notes" } | null>(null);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    onChange({ ...subject, topics: [...subject.topics, { id: newId(), title: t, done: false, notes: "", doneAt: "", minutes }] });
    setTitle("");
  }

  function addIdeas(ideas: TopicIdea[]) {
    onChange({
      ...subject,
      topics: [...subject.topics, ...ideas.map((i) => ({ id: newId(), title: i.title, done: false, notes: "", doneAt: "", minutes: i.minutes }))],
    });
  }

  const toggle = (id: string) =>
    onChange({
      ...subject,
      topics: subject.topics.map((t) => (t.id !== id ? t : t.done ? { ...t, done: false, doneAt: "" } : { ...t, done: true, doneAt: todayIso() })),
    });
  const remove = (id: string) => onChange({ ...subject, topics: subject.topics.filter((t) => t.id !== id) });
  const setNotes = (id: string, notes: string) => onChange({ ...subject, topics: subject.topics.map((t) => (t.id === id ? { ...t, notes } : t)) });
  const show = (id: string, kind: "practice" | "notes") => setPanel(panel && panel.id === id && panel.kind === kind ? null : { id, kind });

  const done = subject.topics.filter((t) => t.done).length;
  const pct = subject.topics.length ? Math.round((done / subject.topics.length) * 100) : 0;

  return (
    <section>
      <TopicSuggestions subject={subject.name} existing={subject.topics.map((t) => t.title)} onAdd={addIdeas} />

      <form className="row" onSubmit={add}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Topic, e.g. OOP basics" maxLength={120} required />
        <label className="inline">
          Time
          <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {MINUTE_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="primary">
          Add topic
        </button>
      </form>

      {subject.topics.length > 0 && (
        <div className="progress" aria-label={`${pct}% done`}>
          <div style={{ width: `${pct}%` }} />
        </div>
      )}
      {subject.topics.length === 0 ? (
        <p className="muted empty">No topics yet. Add them yourself or let the AI suggest a list.</p>
      ) : (
        <ul className="list">
          {subject.topics.map((t) => (
            <li key={t.id} className={t.done ? "done" : ""}>
              <label className="inline grow">
                <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
                <span>
                  {t.title} <span className="muted">({t.minutes} min)</span>
                </span>
              </label>
              <button type="button" className="link" onClick={() => show(t.id, "notes")}>
                {t.notes ? "Notes *" : "Notes"}
              </button>
              <button type="button" className="link" onClick={() => show(t.id, "practice")}>
                {panel?.id === t.id && panel.kind === "practice" ? "Hide practice" : "Practice (AI)"}
              </button>
              <button type="button" className="link" onClick={() => remove(t.id)} aria-label={`Delete ${t.title}`}>
                Delete
              </button>
              {panel?.id === t.id && panel.kind === "practice" && <PracticeQuestions subject={subject.name} topic={t.title} />}
              {panel?.id === t.id && panel.kind === "notes" && (
                <div className="panel-wide">
                  <textarea rows={4} value={t.notes} onChange={(e) => setNotes(t.id, e.target.value)} placeholder="Your notes for this topic" maxLength={5000} aria-label={`Notes for ${t.title}`} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}