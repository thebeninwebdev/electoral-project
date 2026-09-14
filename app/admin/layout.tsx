import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/authorization";
import { AppShell } from "@/components/portal";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await requireAdmin())) redirect("/login");
  return <AppShell admin>{children}</AppShell>;
}
