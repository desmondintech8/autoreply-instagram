import type { MetadataRoute } from "next";
import { pwa } from "@/theme/tokens";

// See planning/01-prd.md#f-012-alerts-and-pwa-push-v1 (F-012.1)

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "autoreply",
    short_name: "autoreply",
    description: "comment-to-DM for your instagram",
    start_url: "/",
    display: "standalone",
    background_color: pwa.backgroundColor,
    theme_color: pwa.themeColor,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
