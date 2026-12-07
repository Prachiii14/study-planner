import { useState } from "react";
import type { Subject } from "../types";
import { daysUntil, newId } from "../storage";

function examLabel(date: string): string {
  const d = daysUntil(date);
  if (d === null) return "No exam date";
  if (d < 0) return "Exam passed";
  if (d === 0) return "Exam today";
  return `${d} day${d === 1 ? "" : "s"} to exam`;
}

interface Props {
  subjects: Subject[];
  onAdd: (s: Subject) => void;
  onOpen: (id: string) => void;
}

export default function Subjects({ subjects, onAdd, onOpen }: Props) {
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    onAdd({ id: newId(), name: n, examDate, topics: [], resources: [] });
    setName("");
    setExamDate("");
  }

  return (
    <div>
      <h1>Subjects</h1>
      <p className="muted">Add your subjects, their topics, and the best teachers and videos to learn from.</p>
      <form className="row" onSubmit={submit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject, e.g. Java" maxLength={60} required />
        <label className="inline">
          Exam date
          <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
        </label>
        <button type="submit" className="primary">
          Add subject
        </button>
      </form>

      {subjects.length === 0 ? (
        <p className="muted empty">No subjects yet. Add your first one above.</p>
      ) : (
        <ul className="subjects">
          {subjects.map((s) => {
            const done = s.topics.filter((t) => t.done).length;
            return (
              <li key={s.id}>
                <button type="button" className="subject-card" onClick={() => onOpen(s.id)}>
                  <strong>{s.name}</strong>
                  <span className="muted">{examLabel(s.examDate)}</span>
                  <span className="muted">
                    {done}/{s.topics.length} topics done · {s.resources.length} resources
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}