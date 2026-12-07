import { useState } from "react";
import type { Resource, ResourceKind, Subject } from "../types";
import type { TeacherSuggestion } from "../api";
import { isYouTube, newId, safeUrl } from "../storage";
import TeacherSuggestions from "./TeacherSuggestions";

interface Props {
  subject: Subject;
  onChange: (s: Subject) => void;
}

export default function ResourcesTab({ subject, onChange }: Props) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [teacher, setTeacher] = useState("");
  const [kind, setKind] = useState<ResourceKind>("free");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<"all" | ResourceKind>("all");
  const [error, setError] = useState("");

  function fill(s: TeacherSuggestion) {
    setTitle(`${subject.name} by ${s.name}`);
    setTeacher(s.name);
    setKind(s.cost === "paid" ? "paid" : "free");
    setNote(s.good_for);
    setUrl("");
    setError("Filled in. Open the teacher on YouTube, copy a link, and paste it in the Link box.");
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const safe = safeUrl(url);
    if (!safe) {
      setError("Enter a valid link that starts with http or https.");
      return;
    }
    setError("");
    const r: Resource = { id: newId(), title: title.trim(), url: safe, teacher: teacher.trim(), kind, note: note.trim() };
    onChange({ ...subject, resources: [r, ...subject.resources] });
    setTitle("");
    setUrl("");
    setTeacher("");
    setNote("");
  }
  const remove = (id: string) => onChange({ ...subject, resources: subject.resources.filter((r) => r.id !== id) });

  const shown = subject.resources.filter((r) => filter === "all" || r.kind === filter);

  return (
    <section>
      <TeacherSuggestions subject={subject.name} onUse={fill} />
      <form className="form" onSubmit={add}>
        <div className="grid">
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Java full course" maxLength={120} required />
          </label>
          <label>
            Link
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="youtube.com/..." required />
          </label>
          <label>
            Teacher or channel
            <input value={teacher} onChange={(e) => setTeacher(e.target.value)} maxLength={80} />
          </label>
          <label>
            Type
            <select value={kind} onChange={(e) => setKind(e.target.value as ResourceKind)}>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          </label>
        </div>
        <label>
          What does this teacher teach well? (optional)
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary">
          Add resource
        </button>
      </form>

      <div className="tabs small" role="group" aria-label="Filter">
        {(["all", "free", "paid"] as const).map((f) => (
          <button key={f} type="button" className={filter === f ? "tab active" : "tab"} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f === "free" ? "Free" : "Paid"}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="muted empty">No resources here yet.</p>
      ) : (
        <ul className="list resources">
          {shown.map((r) => (
            <li key={r.id}>
              <div className="grow">
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.title}
                </a>
                <div className="meta">
                  <span className={`badge ${r.kind}`}>{r.kind === "free" ? "Free" : "Paid"}</span>
                  {isYouTube(r.url) && <span className="badge yt">YouTube</span>}
                  {r.teacher && <span className="muted">{r.teacher}</span>}
                </div>
                {r.note && <p className="note">{r.note}</p>}
              </div>
              <button type="button" className="link" onClick={() => remove(r.id)} aria-label={`Delete ${r.title}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}