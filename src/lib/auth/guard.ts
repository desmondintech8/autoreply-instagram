import { redirect } from "next/navigation";
import { hasOwnerSession } from "./session";

// See planning/01-prd.md#f-001-owner-sign-in-mvp

export async function requireOwner(): Promise<void> {
  if (!(await hasOwnerSession())) redirect("/sign-in");
}

export async function requireOwnerForRoute(): Promise<Response | null> {
  if (await hasOwnerSession()) return null;
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
