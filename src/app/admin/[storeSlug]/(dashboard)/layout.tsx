import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminLocale, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();

  return (
    <AdminShell storeSlug={storeSlug} storeName={store.name} locale={locale}>
      {children}
    </AdminShell>
  );
}
