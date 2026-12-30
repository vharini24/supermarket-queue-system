import { useState, lazy, Suspense, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  Outlet,
} from "react-router-dom";
import { QueryClientProvider, useMutation } from "@tanstack/react-query";
import {
  ShoppingBasket,
  Sun,
  Moon,
  Eye,
  EyeOff,
  LogOut,
  ChartColumn,
  PanelsTopLeft,
  UserRound,
  ShieldCheck,
  WifiOff,
  Clock3,
} from "lucide-react";
import {
  cache,
  request,
  useLive,
  useSession,
  save,
  mock,
  instruction,
  numberOf,
  type Session,
  type Role,
} from "./api";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./style.css";
const Board = lazy(() => import("./Board"));
const Analytics = lazy(() => import("./Analytics"));
export function Updated({ time, error }: { time: number; error: boolean }) {
  return (
    <small className={error ? "error" : ""}>
      {error ? "Disconnected · " : ""}
      {time
        ? "Last updated " + new Date(time).toLocaleTimeString()
        : error
          ? "Retrying…"
          : "Connecting…"}
    </small>
  );
}
function Display() {
  const { data, isError, dataUpdatedAt } = useLive("display");
  const last = useRef<number>(undefined),
    sign = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      data &&
      last.current !== undefined &&
      last.current !== data.version &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      sign.current?.animate([{ opacity: 0.55 }, { opacity: 1 }], 160);
    last.current = data?.version;
  }, [data]);
  return (
    <main className="display">
      <div aria-live="polite" aria-atomic="true" ref={sign}>
        <div key={data?.version}>
          {isError ? <WifiOff /> : data?.state === "ready" ? <Clock3 /> : null}
          <h1>{instruction(data, isError)}</h1>
          {!isError && data?.state === "assigned" && (
            <strong>{numberOf(data.counter)}</strong>
          )}
        </div>
      </div>
      <Updated time={dataUpdatedAt} error={isError} />
    </main>
  );
}
function Brand() {
  return (
    <div className="brand">
      <ShoppingBasket size={34} />
      Checkout
    </div>
  );
}
function Theme() {
  const [dark, set] = useState(
    document.documentElement.classList.contains("dark"),
  );
  return (
    <button
      aria-label={"Use " + (dark ? "light" : "dark") + " theme"}
      onClick={() => {
        document.documentElement.classList.toggle("dark", !dark);
        localStorage.theme = dark ? "light" : "dark";
        set(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
function Login() {
  const session = useSession();
  const [role, set] = useState<Role>("staff"),
    [show, toggle] = useState(false);
  const login = useMutation({
    networkMode: "always",
    mutationFn: (password: string) =>
      request<Session>("/auth/login", "POST", { username: role, password }),
    onSuccess: save,
  });
  if (session) return <Navigate replace to="/staff" />;
  return (
    <main className="login">
      <header>
        <Brand />
        <Theme />
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate(String(new FormData(e.currentTarget).get("password")));
        }}
      >
        <h1>Sign in</h1>
        <fieldset disabled={login.isPending}>
          <legend>Choose your role</legend>
          <div className="roles">
            {(["staff", "admin"] as const).map((r) => (
              <button
                type="button"
                aria-pressed={role === r}
                key={r}
                onClick={() => {
                  set(r);
                  login.reset();
                }}
              >
                {r === "staff" ? <UserRound /> : <ShieldCheck />}
                {r === "staff" ? "Staff" : "Admin"}
              </button>
            ))}
          </div>
          <label htmlFor="pw">Password</label>
          <div className="input">
            <input
              id="pw"
              type={show ? "text" : "password"}
              name="password"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => toggle(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {login.error && (
            <p className="error" role="alert">
              {login.error.message}
            </p>
          )}
          <button className="primary w-full mt-6">
            {login.isPending ? "Signing in…" : "Sign in"}
          </button>
        </fieldset>
        <div className="barcode" />
      </form>
    </main>
  );
}
function Staff() {
  const auth = useSession();
  if (!auth) return <Navigate replace to="/login" />;
  return (
    <>
      <header>
        <Brand />
        <nav>
          <NavLink end to="/staff">
            <PanelsTopLeft />
            Lane board
          </NavLink>
          <NavLink to="/staff/analytics">
            <ChartColumn />
            Analytics
          </NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <span className="capitalize">{auth.role}</span>
          <Theme />
          <button aria-label="Sign out" onClick={() => save(null)}>
            <LogOut />
          </button>
        </div>
      </header>
      <main className="floor">
        <Outlet />
      </main>
    </>
  );
}
document.documentElement.classList.toggle(
  "dark",
  localStorage.theme
    ? localStorage.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches,
);
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={cache}>
    <BrowserRouter>
      {mock && <div className="mock">Mock data</div>}
      <Suspense fallback="Loading…">
        <Routes>
          <Route path="/display" element={<Display />} />
          <Route path="/login" element={<Login />} />
          <Route path="/staff" element={<Staff />}>
            <Route index element={<Board />} />
            <Route path="analytics" element={<Analytics />} />
          </Route>
          <Route path="*" element={<Navigate replace to="/staff" />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </QueryClientProvider>,
);
