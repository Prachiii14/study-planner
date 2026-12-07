import { useState } from "react";
import type { Subject } from "../types";
import ResourcesTab from "./ResourcesTab";
import TopicsTab from "./TopicsTab";

interface Props {
  subject: Subject;
  onBack: () => void;
  onChange: (s: Subject) => void;
  onDelete: () => void;
}

type Tab = "topics" | "resources";

export default function SubjectView({ subject, onBack, onChange, onDelete }: Props) {
  const [tab, setTab] = useState<Tab>("topics");

  return (
    <div>
      <button type="button" className="link" onClick={onBack}>
        &larr; All subjects
      </button>
      <div className="head">
        <h1>{subject.name}</h1>
        <label className="inline">
          Exam date
          <input type="date" value={subject.examDate} onChange={(e) => onChange({ ...subject, examDate: e.target.value })} />
        </label>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Delete ${subject.name} and everything in it?`)) onDelete();
          }}
        >
          Delete subject
        </button>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "topics"} className={tab === "topics" ? "tab active" : "tab"} onClick={() => setTab("topics")}>
          Topics ({subject.topics.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === "resources"} className={tab === "resources" ? "tab active" : "tab"} onClick={() => setTab("resources")}>
          Teachers &amp; videos ({subject.resources.length})
        </button>
      </div>

      {tab === "topics" ? <TopicsTab subject={subject} onChange={onChange} /> : <ResourcesTab subject={subject} onChange={onChange} />}
    </div>
  );
}