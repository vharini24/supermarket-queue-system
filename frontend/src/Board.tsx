import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Search,
  Clock3,
  LockKeyhole,
  ReceiptText,
  Check,
  UsersRound,
  CircleDot,
  ScanBarcode,
  Power,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import CountUp from "./components/CountUp";
import {
  cache,
  useLive,
  useSession,
  request,
  historyKey,
  numberOf,
  type Counter,
  type Change,
  type Bill,
  current,
} from "./api";
import { Updated } from "./main";
export function history(): Bill[] {
  return JSON.parse(sessionStorage.getItem(historyKey) || "[]");
}
export default function Board() {
  const auth = useSession();
  const { data = [], isError, error, dataUpdatedAt } = useLive("counters");
  const [search, set] = useState(""),
    [note, notify] = useState(""),
    [bills, record] = useState(history);
  const reduced = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, select] = useState<Counter>();
  const selected = data.find((c) => c.counter_id === target?.counter_id);
  const action = useMutation({
    networkMode: "always",
    mutationFn: ({ path, open }: { path: string; open?: boolean }) =>
      open === undefined
        ? request<Change>(path, "POST")
        : request<Change>(path, "PATCH", { is_open: open }),
    onMutate: () => notify(""),
    onSuccess: (result) => {
      if (current() === auth && "actual_seconds" in result) {
        const next = [...history(), result];
        sessionStorage.setItem(historyKey, JSON.stringify(next));
        record(next);
        notify(
          result.visit_id + " finished in " + result.actual_seconds + " s",
        );
      }
    },
    onSettled: () => cache.invalidateQueries({ queryKey: ["counters"] }),
  });
  const busy = action.isPending || isError;
  const open = data.filter((c) => c.is_open).length;
  const term = search.trim().toLowerCase();
  const matches = (c: Counter) =>
    !!term &&
    [c.active_visit, ...c.waiting].some((id) =>
      id?.toLowerCase().includes(term),
    );
  const found = data.filter(matches);
  return (
    <>
      <div className="heading">
        <div>
          <h1>Lane board</h1>
          <Updated time={dataUpdatedAt} error={isError} />
        </div>
        <form
          className="input"
          onSubmit={(e) => {
            e.preventDefault();
            if (found.length)
              document
                .getElementById(found[0].counter_id)
                ?.scrollIntoView({ block: "center" });
          }}
        >
          <Search />
          <input
            type="search"
            aria-label="Find visit ID"
            placeholder="Find visit ID"
            value={search}
            onChange={(e) => set(e.target.value)}
          />
        </form>
      </div>
      {term && (
        <p role="status">
          {found.length
            ? found.map((c) => "Counter " + numberOf(c.counter_id)).join(", ")
            : "No matching visit"}
        </p>
      )}
      {dataUpdatedAt > 0 && (
        <div className="totals">
          <span>
            <CircleDot />
            {open} open
          </span>
          <span>
            <LockKeyhole />
            {data.length - open} closed
          </span>
          <span>
            <ScanBarcode />
            {data.filter((c) => c.active_visit).length} billing
          </span>
          <span>
            <UsersRound />
            {data.reduce((n, c) => n + c.waiting.length, 0)} waiting
          </span>
          <span>
            <ReceiptText />
            {reduced || !note || !bills.length ? (
              bills.length
            ) : (
              <CountUp
                key={bills.length}
                from={bills.length - 1}
                to={bills.length}
                duration={0.2}
                trigger="load"
                className="tabular-nums"
              />
            )}{" "}
            completed this session
          </span>
        </div>
      )}
      <p role="status" className={action.error || error ? "error" : "success"}>
        {action.error?.message || error?.message || note}
      </p>
      <div className="lanes">
        {data.map((c) => {
          const { counter_id: id, is_open, active_visit: active, waiting } = c;
          const visit = active || waiting[0];
          return (
            <section
              id={id}
              aria-label={"Counter " + numberOf(id)}
              className={
                (is_open ? "" : "closed ") + (matches(c) ? "match" : "")
              }
              key={id}
            >
              <div className="plate">
                <strong>{numberOf(id)}</strong>
                <div>
                  Counter
                  <div className="status">
                    {is_open ? <CircleDot /> : <LockKeyhole />}
                    {is_open ? "Open" : "Closed"}
                  </div>
                </div>
                {auth?.role === "admin" && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      select(c);
                      dialog.current?.showModal();
                    }}
                  >
                    <Power />
                    {is_open ? "Close" : "Open"}
                  </button>
                )}
              </div>
              <div className="deck">
                <div className="flex justify-between gap-2 flex-wrap">
                  <span className={active ? "billing" : ""}>
                    {active ? "Billing" : "Idle"}
                  </span>
                  <span>
                    <Clock3 />
                    Wait {c.wait_seconds} s
                  </span>
                </div>
                {visit ? (
                  <>
                    <h2>
                      {!active && <small>Next � </small>}
                      {visit}
                    </h2>
                    <button
                      disabled={busy}
                      className={"w-full " + (active ? "finish" : "primary")}
                      onClick={() =>
                        action.mutate({
                          path:
                            "/billing/" +
                            encodeURIComponent(visit) +
                            "/" +
                            (active ? "complete" : "start"),
                        })
                      }
                    >
                      {active ? <Check /> : <ScanBarcode />}
                      {active ? "Finish billing" : "Start billing"}
                    </button>
                  </>
                ) : (
                  <div className={is_open ? "empty" : "shutter"}>
                    {is_open ? <ReceiptText /> : <LockKeyhole />}
                    {is_open ? "No current bill" : "Lane closed"}
                  </div>
                )}
              </div>
              <div className="queue">
                <h3>
                  Queue <span>{waiting.length}</span>
                </h3>
                <ol>
                  {waiting.map((v, i) => (
                    <li key={v}>
                      <b>{i + 1}</b>
                      {v}
                      {!i && <small>Next</small>}
                    </li>
                  ))}
                </ol>
                {!waiting.length && <small>No one waiting</small>}
              </div>
            </section>
          );
        })}
      </div>
      <dialog ref={dialog} aria-labelledby="confirm-title">
        {target && (
          <>
            <h2 id="confirm-title">
              {target.is_open ? "Close" : "Open"} counter{" "}
              {numberOf(target.counter_id)}?
            </h2>
            {target.is_open && !!selected?.waiting.length && (
              <p>Waiting customers will not be reassigned.</p>
            )}
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => dialog.current?.close()}>Cancel</button>
              <button
                className="primary"
                disabled={busy || selected?.is_open !== target.is_open}
                onClick={() => {
                  dialog.current?.close();
                  action.mutate({
                    path: "/counters/" + target.counter_id + "/status",
                    open: !target.is_open,
                  });
                }}
              >
                Confirm
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
