import { Lock } from "lucide-react";
import { redirect } from "next/navigation";
import { getAdminLocale, getAdminSession } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getStoreByKey } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { storeSlug } = await params;
  const query = await searchParams;
  const locale = await getAdminLocale();

  const store = await getStoreByKey(storeSlug);
  if (!store) redirect("/");

  const session = await getAdminSession();
  if (session?.storeId === store.id) redirect(`/admin/${storeSlug}`);


  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl bg-white p-8 ring-1 ring-sand-200">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <Lock className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">{t(locale, "loginTitle")}</h1>
        <p className="mt-1 text-sm font-semibold text-brand-700">{store.name}</p>
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "loginDesc")}</p>

        <form method="post" action={`/api/admin/${storeSlug}/auth`} className="mt-6 space-y-4">
          <input type="hidden" name="_action" value="login" />
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
              {t(locale, "adminEmail")}
            </label>
            <input
              type="email"
              name="email"
              required
              dir="ltr"
              autoComplete="username"
              className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
              {t(locale, "adminPassword")}
            </label>
            <input
              type="password"
              name="password"
              required
              dir="ltr"
              autoComplete="current-password"
              className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
            />
          </div>
          {query.error && (
            <p className="text-sm font-medium text-rose-600">{t(locale, "invalidCredentials")}</p>
          )}
          <button
            type="submit"
            className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
          >
            {t(locale, "signIn")}
          </button>
        </form>

      </div>
    </div>
  );
}
