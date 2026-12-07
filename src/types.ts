export const DEFAULT_MINUTES = 45;

export interface Topic {
  id: string;
  title: string;
  done: boolean;
  notes: string;
  doneAt: string; // YYYY-MM-DD the day it was finished, or ""
  minutes: number; // how long this topic should take
}

export type ResourceKind = "free" | "paid";

export interface Resource {
  id: string;
  title: string;
  url: string;
  teacher: string; // teacher or channel name
  kind: ResourceKind;
  note: string; // what this teacher is good at
}

export interface Subject {
  id: string;
  name: string;
  examDate: string; // YYYY-MM-DD or ""
  topics: Topic[];
  resources: Resource[];
}

export interface Settings {
  hoursPerDay: number;
}

export interface AppData {
  subjects: Subject[];
  settings: Settings;
  focusDays: string[]; // days on which a Pomodoro focus session was finished
}