import type { ReactNode } from "react";
import { getAdminLocale } from "@/lib/auth";
import { dirOf } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminRootLayout({ children }: { children: ReactNode }) {
  const locale = await getAdminLocale();
  return (
    <div dir={dirOf(locale)} lang={locale} className="min-h-screen bg-sand-50 text-ink">
      {children}
    </div>
  );
}
