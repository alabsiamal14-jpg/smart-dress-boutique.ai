import { redirect } from "next/navigation";
import { getAdminLocale } from "@/lib/auth";
import { isLocalAdmin } from "@/lib/local-admin-auth";
import { t } from "@/lib/i18n";
import { AssistantPanel } from "@/components/admin/assistant-panel";

export const dynamic = "force-dynamic";

export default async function AssistantsPage() {
  if (!(await isLocalAdmin())) redirect("/admin/login");
  const locale = await getAdminLocale();
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "assistants")}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t(locale, "assistantsDesc")}</p>
      <p className="mt-1 text-[11px] text-ink-soft">{t(locale, "assistantNote")}</p>
      <div className="mt-6">
        <AssistantPanel locale={locale} />
      </div>
    </main>
  );
}
