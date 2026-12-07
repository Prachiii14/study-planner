const BASE: string = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8001";

export type Level = "beginner" | "intermediate" | "advanced";

export interface TeacherSuggestion {
  name: string;
  platform: string;
  cost: "free" | "paid" | "both";
  good_for: string;
}

export interface PracticeQuestion {
  question: string;
  answer: string;
}

export interface TopicIdea {
  title: string;
  minutes: number;
}

export interface AnswerCheck {
  verdict: "correct" | "partly" | "incorrect";
  feedback: string;
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(method: "GET" | "POST" | "PUT", path: string, body?: unknown, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError("Cannot reach the server. If it was idle, wait a minute and try again.", 0);
  }
  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const data = (await res.json()) as { detail?: unknown };
      if (typeof data.detail === "string") message = data.detail;
      else if (res.status === 422) message = "Please check what you typed and try again.";
    } catch {
      /* keep the default message */
    }
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  teachers: (subject: string, level: Level) =>
    request<{ suggestions: TeacherSuggestion[] }>("POST", "/ai/teachers", { subject, level }).then((r) => r.suggestions),
  questions: (subject: string, topic: string, count = 5) =>
    request<{ questions: PracticeQuestion[] }>("POST", "/ai/questions", { subject, topic, count }).then((r) => r.questions),
  topics: (subject: string, count = 10) =>
    request<{ topics: TopicIdea[] }>("POST", "/ai/topics", { subject, count }).then((r) => r.topics),
  check: (subject: string, topic: string, question: string, answer: string, student_answer: string) =>
    request<AnswerCheck>("POST", "/ai/check", { subject, topic, question, answer, student_answer }),

  register: (email: string, password: string, name: string) =>
    request<{ token: string; user: AuthUser }>("POST", "/auth/register", { email, password, name }),
  login: (email: string, password: string) => request<{ token: string; user: AuthUser }>("POST", "/auth/login", { email, password }),
  me: (token: string) => request<AuthUser>("GET", "/auth/me", undefined, token),
  getData: (token: string) => request<{ data: unknown }>("GET", "/data", undefined, token),
  putData: (token: string, data: unknown) => request<{ ok: boolean }>("PUT", "/data", { data }, token),
};