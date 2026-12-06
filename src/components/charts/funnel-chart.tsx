import type { Stats } from "@/lib/db/queries/stats";

// See planning/01-prd.md#f-009 (F-009.5) and planning/decisions.md#D-039

function pct(part: number, whole: number): string {
  if (whole <= 0) return "n/a";
  return `${Math.round((part / whole) * 100)}%`;
}

export function FunnelChart({
  stats,
}: {
  stats: Pick<Stats, "matched" | "delivered" | "uniqueClicks">;
}) {
  const steps = [
    {
      label: "matched",
      value: stats.matched,
      fill: "var(--secondary)",
      conv: null,
    },
    {
      label: "delivered",
      value: stats.delivered,
      fill: "var(--success)",
      conv: pct(stats.delivered, stats.matched),
    },
    {
      label: "clicked",
      value: stats.uniqueClicks,
      fill: "var(--primary)",
      conv: pct(stats.uniqueClicks, stats.delivered),
    },
  ];
  const max = Math.max(stats.matched, stats.delivered, stats.uniqueClicks, 1);
  const rowH = 44;
  const labelW = 84;
  const barW = 400;
  const height = steps.length * rowH;
  const summary = `funnel: ${steps
    .map(
      (s) =>
        `${s.label} ${s.value}${s.conv ? ` (${s.conv} of previous step)` : ""}`,
    )
    .join(", ")}`;

  return (
    <figure className="grid gap-2">
      <svg
        viewBox={`0 0 ${labelW + barW + 120} ${height}`}
        width="100%"
        role="img"
        aria-label={summary}
        className="block h-auto w-full"
      >
        {steps.map((s, i) => {
          const w = s.value === 0 ? 2 : Math.max(2, (s.value / max) * barW);
          const y = i * rowH;
          return (
            <g key={s.label}>
              <text
                x={0}
                y={y + 26}
                fill="var(--text)"
                fontSize={14}
                fontWeight={600}
              >
                {s.label}
              </text>
              <rect
                x={labelW}
                y={y + 8}
                width={w}
                height={28}
                rx={4}
                fill={s.fill}
              />
              <text
                x={labelW + w + 8}
                y={y + 27}
                fill="var(--text)"
                fontSize={14}
                fontWeight={700}
              >
                {s.value.toLocaleString("en-US")}
                {s.conv ? ` (${s.conv})` : ""}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">
        <table>
          <caption>funnel counts and step conversion</caption>
          <thead>
            <tr>
              <th scope="col">step</th>
              <th scope="col">count</th>
              <th scope="col">of previous step</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={s.label}>
                <th scope="row">{s.label}</th>
                <td>{s.value}</td>
                <td>{s.conv ?? "n/a"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
