import { useState } from "react";
import { api } from "../api";
import type { Level, TeacherSuggestion } from "../api";

interface Props {
  subject: string;
  onUse: (s: TeacherSuggestion) => void;
}

export default function TeacherSuggestions({ subject, onUse }: Props) {
  const [level, setLevel] = useState<Level>("beginner");
  const [items, setItems] = useState<TeacherSuggestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function suggest() {
    setLoading(true);
    setError("");
    try {
      setItems(await api.teachers(subject, level));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get suggestions");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="suggest">
      <div className="row tight">
        <strong>Need ideas?</strong>
        <select value={level} onChange={(e) => setLevel(e.target.value as Level)} aria-label="Level">
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <button type="button" onClick={() => void suggest()} disabled={loading}>
          {loading ? "Thinking..." : `Suggest ${subject} teachers (AI)`}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {items && (
        <>
          <ul className="list">
            {items.map((s) => (
              <li key={s.name}>
                <div className="grow">
                  <strong>{s.name}</strong>
                  <div className="meta">
                    <span className={`badge ${s.cost === "paid" ? "paid" : "free"}`}>
                      {s.cost === "both" ? "Free + paid" : s.cost === "paid" ? "Paid" : "Free"}
                    </span>
                    {s.platform && <span className="muted">{s.platform}</span>}
                  </div>
                  {s.good_for && <p className="note">{s.good_for}</p>}
                  <div className="meta">
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.name} ${subject}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Find on YouTube
                    </a>
                    <button type="button" className="link" onClick={() => onUse(s)}>
                      Fill the form with this
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="hint">AI can be wrong. Check a teacher on YouTube before you rely on them, then paste the link below.</p>
        </>
      )}
    </div>
  );
}
