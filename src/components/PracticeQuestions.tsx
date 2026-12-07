import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { AnswerCheck, PracticeQuestion } from "../api";

const VERDICT: Record<AnswerCheck["verdict"], string> = {
  correct: "Correct",
  partly: "Partly right",
  incorrect: "Not quite",
};

function QuestionItem({ subject, topic, q }: { subject: string; topic: string; q: PracticeQuestion }) {
  const [mine, setMine] = useState("");
  const [result, setResult] = useState<AnswerCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    setBusy(true);
    setError("");
    try {
      setResult(await api.check(subject, topic, q.question, q.answer, mine.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check the answer");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <p>{q.question}</p>
      <textarea rows={2} value={mine} onChange={(e) => setMine(e.target.value)} placeholder="Write your answer" maxLength={1000} aria-label="Your answer" />
      <div className="row tight">
        <button type="button" onClick={() => void check()} disabled={busy || mine.trim().length === 0}>
          {busy ? "Checking..." : "Check my answer (AI)"}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <p className={`verdict ${result.verdict}`} role="status">
          <strong>{VERDICT[result.verdict]}.</strong> {result.feedback}
        </p>
      )}
      <details>
        <summary>Show model answer</summary>
        <p className="note">{q.answer}</p>
      </details>
    </li>
  );
}

export default function PracticeQuestions({ subject, topic }: { subject: string; topic: string }) {
  const [items, setItems] = useState<PracticeQuestion[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api
      .questions(subject, topic)
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not get questions"))
      .finally(() => setLoading(false));
  }, [subject, topic]);

  useEffect(load, [load]);

  return (
    <div className="practice">
      {loading && <p className="muted">Writing questions...</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {items && !loading && (
        <ol>
          {items.map((q) => (
            <QuestionItem key={q.question} subject={subject} topic={topic} q={q} />
          ))}
        </ol>
      )}
      {!loading && (
        <button type="button" onClick={load}>
          {error ? "Try again" : "New questions"}
        </button>
      )}
      <p className="hint">Made and checked by AI, so double-check anything important.</p>
    </div>
  );
}