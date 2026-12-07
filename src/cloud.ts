import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { AuthUser } from "./api";
import { clearLocalData, emptyData, normalizeData } from "./storage";
import type { AppData } from "./types";

const TOKEN_KEY = "study_planner_token";

export type SyncStatus = "off" | "saving" | "saved" | "error";

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Optional account: when logged in, the data is also saved on the server so it follows you to any device.
 * Without login everything stays in this browser.
 */
export function useCloud(data: AppData, replace: (d: AppData) => void) {
  const [token, setToken] = useState<string | null>(readToken);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<SyncStatus>("off");
  const ready = useRef(false); // true once the first download from the server is done
  const skipNext = useRef(false); // do not upload the data we have just downloaded
  const latest = useRef(data);
  latest.current = data;

  const logout = useCallback(() => {
    writeToken(null);
    setToken(null);
    setUser(null);
    setStatus("off");
    ready.current = false;
  }, []);

  // After login (or on page load with a saved login): get the account and pull its data.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const me = await api.me(token);
        if (cancelled) return;
        setUser(me);
        const { data: remote } = await api.getData(token);
        if (cancelled) return;
        const server = normalizeData(remote);
        if (remote && server.subjects.length > 0) {
          skipNext.current = true;
          replace(server);
        } else if (latest.current.subjects.length > 0) {
          await api.putData(token, latest.current); // first login: keep what you already wrote on this device
        }
        ready.current = true;
        setStatus("saved");
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) logout();
        else setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, replace, logout]);

  // Save changes to the account a moment after you stop typing.
  useEffect(() => {
    if (!token || !ready.current) return;
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    setStatus("saving");
    const timer = window.setTimeout(() => {
      api
        .putData(token, data)
        .then(() => setStatus("saved"))
        .catch((e) => {
          if (e instanceof ApiError && e.status === 401) logout();
          else setStatus("error");
        });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [data, token, logout]);

  const accept = useCallback((t: string, u: AuthUser) => {
    writeToken(t);
    setUser(u);
    setToken(t);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api.login(email, password);
    accept(r.token, r.user);
  }, [accept]);

  const register = useCallback(async (email: string, password: string, name: string) => {
    const r = await api.register(email, password, name);
    accept(r.token, r.user);
  }, [accept]);

  /** Log out and remove the data from this device (it stays safe in the account). */
  const logoutAndClear = useCallback(async () => {
    if (token && ready.current) {
      try {
        await api.putData(token, latest.current);
      } catch {
        /* the last change may not have been saved; the user chose to log out */
      }
    }
    logout();
    clearLocalData();
    replace(emptyData());
  }, [token, logout, replace]);

  return { user, loggedIn: token !== null, status, login, register, logout: logoutAndClear };
}