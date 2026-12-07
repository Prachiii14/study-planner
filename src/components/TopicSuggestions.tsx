import { useState } from "react";
import { api } from "../api";
import type { TopicIdea } from "../api";

interface Props {
  subject: string;
  existing: string[];
  onAdd: (ideas: TopicIdea[]) => void;
}

export default function TopicSuggestions({ subject, existing, onAdd }: Props) {
  const [ideas, setIdeas] = useState<TopicIdea[] | null>(null);
  const [chosen, setChosen] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function suggest() {
    setLoading(true);
    setError("");
    try {
      const have = new Set(existing.map((t) => t.toLowerCase()));
      const fresh = (await api.topics(subject, 10)).filter((i) => !have.has(i.title.toLowerCase()));
      setIdeas(fresh);
      setChosen(new Set(fresh.map((_, i) => i)));
      if (fresh.length === 0) setError("The AI had nothing new to add. Your list may already be complete.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get topics");
    } finally {
      setLoading(false);
    }
  }

  function toggle(i: number) {
    const next = new Set(chosen);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setChosen(next);
  }

  function addChosen() {
    if (!ideas) return;
    onAdd(ideas.filter((_, i) => chosen.has(i)));
    setIdeas(null);
  }

  return (
    <div className="suggest">
      <div className="row tight">
        <strong>Not sure what to study?</strong>
        <button type="button" onClick={() => void suggest()} disabled={loading}>
          {loading ? "Thinking..." : `Suggest ${subject} topics (AI)`}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {ideas && ideas.length > 0 && (
        <>
          <ul className="list">
            {ideas.map((i, idx) => (
              <li key={i.title}>
                <label className="inline grow">
                  <input type="checkbox" checked={chosen.has(idx)} onChange={() => toggle(idx)} />
                  <span>
                    {i.title} <span className="muted">({i.minutes} min)</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="row tight">
            <button type="button" className="primary" onClick={addChosen} disabled={chosen.size === 0}>
              Add {chosen.size} topic{chosen.size === 1 ? "" : "s"}
            </button>
            <button type="button" onClick={() => setIdeas(null)}>
              Cancel
            </button>
          </div>
          <p className="hint">AI can miss things. Edit the list to match your syllabus.</p>
        </>
      )}
    </div>
  );
}