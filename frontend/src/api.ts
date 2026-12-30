import { useRef, useSyncExternalStore } from "react";
import { useQuery, QueryClient } from "@tanstack/react-query";
export type Role = "admin" | "staff";
export type Session = { role: Role; access_token: string };
export type Display = { version: number } & (
  | { state: "ready" | "no_capacity"; counter: null }
  | { state: "assigned"; counter: string }
);
export type Counter = {
  counter_id: string;
  is_open: boolean;
  active_visit: string | null;
  waiting: string[];
  wait_seconds: number;
};
export type Bill = {
  visit_id: string;
  status: "completed";
  actual_seconds: number;
};
export type Change =
  | Bill
  | { status: "billing"; visit_id: string }
  | Pick<Counter, "counter_id" | "is_open">;
export const mock = import.meta.env.VITE_MOCK === "true";
const base =
  import.meta.env.VITE_API_BASE_URL || "/api/v1";
const key = mock ? "demo" : "checkout";
export const historyKey = key + "-bills";
export const cache = new QueryClient();
let session: Session | null;
const listeners = new Set<() => void>();
export function current() {
  return session === undefined
    ? (session = JSON.parse(sessionStorage.getItem(key) || "null"))
    : session;
}
export function save(value: Session | null) {
  session = value;
  if (value) sessionStorage.setItem(key, JSON.stringify(value));
  else {
    sessionStorage.removeItem(key);
    sessionStorage.removeItem(historyKey);
    cache.clear();
  }
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useSession() {
  return useSyncExternalStore(subscribe, current);
}
export class ApiError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message);
  }
}
export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const auth = path === "/display" || path === "/auth/login" ? null : current();
  if (mock) return (await import("./mock")).fixture(path, body, auth) as T;
  let res: Response;
  try {
    res = await fetch(base + path, {
      method,
      headers: {
        ...(auth ? { Authorization: "Bearer " + auth.access_token } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.any([
        AbortSignal.timeout(5500),
        ...(signal ? [signal] : []),
      ]),
    });
  } catch {
    throw new ApiError(0, "Server unreachable. Check your connection.");
  }
  if (res.status === 401) save(null);
  const data = await res.json().catch(() => null);
  if (res.status >= 500 && !data)
    throw new ApiError(res.status, "Server unreachable. Check your connection.");
  if (!res.ok || !data)
    throw new ApiError(
      res.status,
      typeof data?.detail === "string"
        ? data.detail
        : "Server error. Please try again.",
    );
  return data;
}
export function useLive<K extends "display" | "counters">(feed: K) {
  const failures = useRef(0);
  const interval = feed === "display" ? 1000 : 2000;
  return useQuery({
    queryKey: [feed],
    queryFn: ({ signal }) =>
      request<K extends "display" ? Display : Counter[]>(
        "/" + feed,
        "GET",
        undefined,
        signal,
      ).then(
        (value) => {
          failures.current = 0;
          return value;
        },
        (error) => {
          if (!signal.aborted) failures.current++;
          throw error;
        },
      ),
    retry: false,
    networkMode: "always",
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
    refetchInterval: () => Math.min(16000, interval * 2 ** failures.current),
    gcTime: 0,
  });
}
export const numberOf = (label: string) =>
  label.replace(/^counter[- ]/i, "").padStart(2, "0");
export function instruction(d?: Display, error = false) {
  if (error) return "Disconnected. Please ask a staff member.";
  if (!d) return "Connecting�";
  return d.state === "assigned"
    ? "Please go to counter"
    : d.state === "ready"
      ? "Please wait here"
      : "All counters closed. Please ask a staff member.";
}
