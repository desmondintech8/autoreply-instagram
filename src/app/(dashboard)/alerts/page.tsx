import { Confetti } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

// See planning/02-design.md#62-component-table (CP-09)

export default function AlertsPage() {
  return (
    <>
      <PageHeader title="alerts" />
      <EmptyState icon={Confetti} title="all clear">
        all clear. nothing needs you right now.
      </EmptyState>
    </>
  );
}
