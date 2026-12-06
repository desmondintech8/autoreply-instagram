import type { Metadata } from "next";
import { Link404 } from "@/components/link-404/link-404";

export const metadata: Metadata = { robots: { index: false } };

export default function NotFoundPage() {
  return <Link404 />;
}
