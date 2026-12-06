import type { DailyPoint } from "@/lib/db/queries/stats";

// See planning/01-prd.md#f-009 (F-009.6) and planning/decisions.md#D-039

const SERIES = [
  {
    key: "matched",
    label: "matched",
    color: "var(--secondary)",
    dash: undefined,
  },
  {
    key: "delivered",
    label: "delivered",
    color: "var(--success)",
    dash: "6 3",
  },
  {
    key: "uniqueClicks",
    label: "unique clicks",
    color: "var(--warning)",
    dash: "2 3",
  },
] as const;

function niceMax(n: number): number {
  if (n <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((v) => v >= n) ?? n;
  return step;
}

function shortDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function DailyLineChart({ points }: { points: DailyPoint[] }) {
  const W = 640;
  const H = 240;
  const padL = 36;
  const padR = 12;
  const padT = 12;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yMax = niceMax(
    Math.max(
      1,
      ...points.flatMap((p) => [p.matched, p.delivered, p.uniqueClicks]),
    ),
  );
  const n = points.length;
  const x = (i: number) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + plotH - (v / yMax) * plotH;
  const ticks = [0, 0.5, 1].map((f) => Math.round(yMax * f));
  const labelIdx = Array.from(new Set([0, Math.floor((n - 1) / 2), n - 1]));
  const first = points[0];
  const last = points[n - 1];
  const totals = SERIES.map(
    (s) => `${s.label} ${points.reduce((a, p) => a + p[s.key], 0)}`,
  ).join(", ");
  const summary = `daily line chart from ${first.day} to ${last.day}: ${totals}`;

  return (
    <figure className="grid gap-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label={summary}
        className="block h-auto w-full"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              x2={W - padR}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--border)"
              strokeWidth={1}
            />
            <text
              x={padL - 6}
              y={y(t) + 4}
              textAnchor="end"
              fill="var(--text-muted)"
              fontSize={11}
            >
              {t}
            </text>
          </g>
        ))}
        {labelIdx.map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 8}
            textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
            fill="var(--text-muted)"
            fontSize={11}
          >
            {shortDay(points[i].day)}
          </text>
        ))}
        {SERIES.map((s) => (
          <g key={s.key}>
            <polyline
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dash}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={points.map((p, i) => `${x(i)},${y(p[s.key])}`).join(" ")}
            />
            {n <= 31
              ? points.map((p, i) => (
                  <circle
                    key={p.day}
                    cx={x(i)}
                    cy={y(p[s.key])}
                    r={2.5}
                    fill={s.color}
                  />
                ))
              : null}
          </g>
        ))}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-text">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <svg width={24} height={8} aria-hidden>
              <line
                x1={0}
                x2={24}
                y1={4}
                y2={4}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dash}
              />
            </svg>
            {s.label}
          </li>
        ))}
      </ul>
      <figcaption className="sr-only">
        <table>
          <caption>daily matched, delivered and unique clicks</caption>
          <thead>
            <tr>
              <th scope="col">day</th>
              <th scope="col">matched</th>
              <th scope="col">delivered</th>
              <th scope="col">unique clicks</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.day}>
                <th scope="row">{p.day}</th>
                <td>{p.matched}</td>
                <td>{p.delivered}</td>
                <td>{p.uniqueClicks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
