import { DownloadSimple } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

// See planning/01-prd.md#f-009 (owner exports)

export function ExportButton({ mediaId }: { mediaId?: string }) {
  const href = mediaId
    ? `/api/export/leads?media=${encodeURIComponent(mediaId)}`
    : "/api/export/leads";
  return (
    <Button asChild variant="ghost">
      <a href={href} download>
        <DownloadSimple size={18} aria-hidden />
        export CSV
      </a>
    </Button>
  );
}
