import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { fontSans } from "@/theme/fonts";
import { pwa, themeCss } from "@/theme/tokens";
import "./globals.css";

export const metadata: Metadata = {
  title: "autoreply",
  appleWebApp: { capable: true, title: "autoreply", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: pwa.themeColor,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontSans.variable}>
      <head>
        <style
          // See src/theme/tokens.ts
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static token CSS
          dangerouslySetInnerHTML={{ __html: themeCss() }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
