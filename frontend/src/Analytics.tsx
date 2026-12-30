import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useLive, numberOf, mock } from "./api";
import { Updated } from "./main";
import { history } from "./Board";
function Chart({
  title,
  unit,
  rows,
}: {
  title: string;
  unit: string;
  rows: { name: string; value: number }[];
}) {
  return (
    <figure>
      <figcaption>
        {title} ({unit}){mock ? " · Simulated" : ""}
      </figcaption>
      {!rows.length ? (
        <p>No data yet</p>
      ) : (
        <>
          <div aria-hidden="true">
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={rows} accessibilityLayer={false}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="name" stroke="var(--sub)" fontSize={13} />
                <YAxis
                  width={40}
                  stroke="var(--sub)"
                  allowDecimals={false}
                  fontSize={13}
                />
                <Bar
                  dataKey="value"
                  fill="var(--accent)"
                  maxBarSize={52}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="values">
            {rows.map((r) => (
              <span key={r.name}>
                {r.name} · {r.value} {unit}
              </span>
            ))}
          </div>
        </>
      )}
    </figure>
  );
}
export default function Analytics() {
  const { data = [], dataUpdatedAt, isError } = useLive("counters");
  return (
    <>
      <div className="heading">
        <h1>Analytics</h1>
        <Updated time={dataUpdatedAt} error={isError} />
      </div>
      <div className="charts">
        <Chart
          title="Current wait"
          unit="s"
          rows={data.map((c) => ({
            name: "Till " + numberOf(c.counter_id),
            value: c.wait_seconds,
          }))}
        />
        <Chart
          title="Queue length"
          unit="people"
          rows={data.map((c) => ({
            name: "Till " + numberOf(c.counter_id),
            value: c.waiting.length,
          }))}
        />
        <Chart
          title="Bill durations this session"
          unit="s"
          rows={history().map((b) => ({
            name: b.visit_id,
            value: b.actual_seconds,
          }))}
        />
      </div>
      <h2>Not available yet</h2>
      <p>
        Average and P95 wait · Utilisation · Prediction error · Count error ·
        Policy comparison
      </p>
    </>
  );
}
