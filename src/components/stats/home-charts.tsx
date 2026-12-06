import { FunnelChart } from "@/components/charts/funnel-chart";
import { OutcomeDonut } from "@/components/charts/outcome-donut";
import { Card, CardTitle } from "@/components/ui/card";
import type { Stats } from "@/lib/db/queries/stats";

// See planning/01-prd.md#f-009 (F-009.5)

export function HomeCharts({ stats }: { stats: Stats }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
      <Card className="grid gap-3">
        <CardTitle>funnel</CardTitle>
        <FunnelChart stats={stats} />
      </Card>
      <Card className="grid gap-3">
        <CardTitle>outcomes</CardTitle>
        <OutcomeDonut stats={stats} />
      </Card>
    </div>
  );
}
