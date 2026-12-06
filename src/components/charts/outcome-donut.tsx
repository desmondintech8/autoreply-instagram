import type { Stats } from "@/lib/db/queries/stats";

// See planning/01-prd.md#f-009 (F-009.5), planning/02-design.md (CT-50 to CT-58) and planning/decisions.md#D-039

type Slice = { label: string; value: number; color: string };

export function OutcomeDonut({
  stats,
}: {
  stats: Pick<
    Stats,
    "sent" | "unlocked" | "gatePending" | "gateExhausted" | "failed" | "skipped"
  >;
}) {
  const slices: Slice[] = [
    { label: "sent", value: stats.sent, color: "var(--success)" },
    { label: "unlocked", value: stats.unlocked, color: "var(--secondary)" },
    { label: "gate pending", value: stats.gatePending, color: "var(--info)" },
    {
      label: "gate exhausted",
      value: stats.gateExhausted,
      color: "var(--warning)",
    },
    { label: "failed", value: stats.failed, color: "var(--danger)" },
    { label: "skipped", value: stats.skipped, color: "var(--neutral)" },
  ];
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = 40;
  const circ = 2 * Math.PI * r;
  const summary = `outcomes of ${total} matched comments: ${slices
    .map((s) => `${s.label} ${s.value}`)
    .join(", ")}`;

  let offset = 0;
  return (
    <figure className="grid items-center gap-4 sm:grid-cols-[10rem_1fr]">
      <svg
        viewBox="0 0 100 100"
        width="100%"
        role="img"
        aria-label={summary}
        className="mx-auto block h-auto w-40 max-w-full"
      >
        <circle
          cx={50}
          cy={50}
          r={r}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth={16}
        />
        {total > 0
          ? slices
              .filter((s) => s.value > 0)
              .map((s) => {
                const len = (s.value / total) * circ;
                const el = (
                  <circle
                    key={s.label}
                    cx={50}
                    cy={50}
                    r={r}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={16}
                    strokeDasharray={`${len} ${circ - len}`}
                    strokeDashoffset={-offset}
                    transform="rotate(-90 50 50)"
                  />
                );
                offset += len;
                return el;
              })
          : null}
        <text
          x={50}
          y={54}
          textAnchor="middle"
          fill="var(--text)"
          fontSize={14}
          fontWeight={700}
        >
          {total.toLocaleString("en-US")}
        </text>
      </svg>
      <figcaption>
        <ul className="grid gap-1.5">
          {slices.map((s) => (
            <li
              key={s.label}
              className="flex items-center gap-2 text-caption text-text"
            >
              <span
                aria-hidden
                className="inline-block size-3 shrink-0 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              <span className="flex-1">{s.label}</span>
              <span className="tabular-nums">
                {s.value.toLocaleString("en-US")}
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
