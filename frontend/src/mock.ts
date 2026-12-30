import {
  ApiError,
  type Session,
  type Counter,
  type Display,
  type Change,
} from "./api";
const counters: Counter[] = [
  {
    counter_id: "counter-1",
    is_open: true,
    active_visit: "visit-001",
    waiting: ["visit-004", "visit-005"],
    wait_seconds: 330,
  },
  {
    counter_id: "counter-2",
    is_open: true,
    active_visit: null,
    waiting: ["visit-003"],
    wait_seconds: 80,
  },
  {
    counter_id: "counter-3",
    is_open: false,
    active_visit: null,
    waiting: [],
    wait_seconds: 0,
  },
];
const display: Display = {
  state: "assigned",
  counter: "Counter 2",
  version: 3,
};
export function fixture(
  path: string,
  body: unknown,
  auth: Session | null,
): Display | Counter[] | Change | Session {
  if (path === "/display") return display;
  if (path === "/auth/login")
    return {
      role: (body as { username: Session["role"] }).username,
      access_token: "mock",
    };
  if (path === "/counters") return structuredClone(counters);
  const [, , id, action] = path.split("/");
  if (action === "status" && auth?.role === "admin") {
    const c = counters.find((x) => x.counter_id === id)!;
    c.is_open = (body as { is_open: boolean }).is_open;
    return { counter_id: id, is_open: c.is_open };
  }
  for (const c of counters) {
    if (action === "start" && !c.active_visit && c.waiting[0] === id) {
      c.active_visit = c.waiting.shift()!;
      return { visit_id: id, status: "billing" };
    }
    if (action === "complete" && c.active_visit === id) {
      c.active_visit = null;
      return { visit_id: id, status: "completed", actual_seconds: 75 };
    }
  }
  throw new ApiError(409, "Visit unavailable");
}
