import "server-only";

import { headers } from "next/headers";

import { auth } from "@/lib/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireAdmin() {
  const session = await getSession();
  const role = session?.user && "role" in session.user ? session.user.role : undefined;
  if (!session || role !== "admin") return null;
  return session;
}
