import { useEffect, useRef, useState } from "react";

type Mode = "focus" | "break";
const LENGTH: Record<Mode, number> = { focus: 25 * 60, break: 5 * 60 };

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    /* sound is optional */
  }
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function Pomodoro({ onFocusDone }: { onFocusDone: () => void }) {
  const [mode, setMode] = useState<Mode>("focus");
  const [left, setLeft] = useState(LENGTH.focus);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const callback = useRef(onFocusDone);
  callback.current = onFocusDone;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((endAt.current - Date.now()) / 1000);
      if (remaining > 0) {
        setLeft(remaining);
        return;
      }
      beep();
      if (mode === "focus") callback.current();
      const next: Mode = mode === "focus" ? "break" : "focus";
      setMode(next);
      setLeft(LENGTH[next]);
      setRunning(false);
    }, 500);
    return () => window.clearInterval(timer);
  }, [running, mode]);

  useEffect(() => {
    document.title = running ? `${fmt(left)} ${mode === "focus" ? "Focus" : "Break"} - Study Planner` : "Study Planner";
    return () => {
      document.title = "Study Planner";
    };
  }, [running, left, mode]);

  function toggle() {
    if (!running) endAt.current = Date.now() + left * 1000;
    setRunning(!running);
  }

  function choose(m: Mode) {
    setMode(m);
    setLeft(LENGTH[m]);
    setRunning(false);
  }

  return (
    <div className="pomodoro">
      <div className="tabs small" role="group" aria-label="Timer mode">
        <button type="button" className={mode === "focus" ? "tab active" : "tab"} onClick={() => choose("focus")}>
          Focus 25
        </button>
        <button type="button" className={mode === "break" ? "tab active" : "tab"} onClick={() => choose("break")}>
          Break 5
        </button>
      </div>
      <div className="clock" role="timer" aria-live="off">
        {fmt(left)}
      </div>
      <div className="row tight">
        <button type="button" className="primary" onClick={toggle}>
          {running ? "Pause" : "Start"}
        </button>
        <button type="button" onClick={() => choose(mode)}>
          Reset
        </button>
      </div>
      <p className="hint">Finished focus sessions count towards your streak.</p>
    </div>
  );
}