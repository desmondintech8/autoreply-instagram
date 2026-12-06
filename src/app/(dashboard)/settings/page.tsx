import { GearSix } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

// See planning/02-design.md#62-component-table (CP-01)

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="settings" />
      <EmptyState icon={GearSix} title="no instagram account yet">
        no instagram account yet. connect it to start sending DMs.
      </EmptyState>
    </>
  );
}
