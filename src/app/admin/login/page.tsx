import { Lock } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminLocale } from "@/lib/auth";
import { hasLocalAdminSession, localAdminConfigured } from "@/lib/local-admin-auth";
import { t } from "@/lib/i18n";
import { PREVIEW_MODE, JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

const errors: Record<string, string> = {
  short: "errPasswordShort",
  mismatch: "errPasswordMismatch",
  invalid: "invalidCredentials",
};

export default async function LocalAdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await hasLocalAdminSession()) redirect("/admin");
  const query = await searchParams;
  const locale = await getAdminLocale();
  const configured = await localAdminConfigured();
  const errorKey = query.error ? errors[query.error] : undefined;

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl bg-white p-8 ring-1 ring-sand-200">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <Lock className="h-6 w-6" />
        </span>

        {!configured && JSON_MODE && process.env.ALLOW_ADMIN_SETUP !== "true" ? (
          <>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">
              {t(locale, "lapTitle")}
            </h1>
            <p className="mt-2 text-sm text-ink-soft">
              {locale === "ar"
                ? "وضع معاينة الواجهة مفعّل؛ لا يتاح للزوار العموميين تعيين كلمة مرور الإدارة."
                : "Frontend preview mode is active; public visitors cannot set an admin password."}
            </p>
            <Link
              href={PREVIEW_MODE ? "/admin" : "/"}
              className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
            >
              {PREVIEW_MODE ? t(locale, "openAdmin") : t(locale, "home")}
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-4 font-display text-2xl font-bold text-ink">
              {configured ? t(locale, "signIn") : t(locale, "platformSetupTitle")}
            </h1>
            <p className="mt-2 text-sm text-ink-soft">
              {configured
                ? t(locale, "loginDesc")
                : "Choose a password for the local admin. No default password is used."}
            </p>

            <form method="post" action="/api/admin/local/auth" className="mt-6 space-y-4">
              <input type="hidden" name="_action" value="login" />
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                  {configured ? t(locale, "adminPassword") : t(locale, "newPassword")}
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={10}
                  autoComplete={configured ? "current-password" : "new-password"}
                  dir="ltr"
                  className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                />
              </div>
              {!configured && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                    {t(locale, "confirmPassword")}
                  </label>
                  <input
                    type="password"
                    name="confirm"
                    required
                    minLength={10}
                    autoComplete="new-password"
                    dir="ltr"
                    className="h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                  />
                </div>
              )}
              {errorKey && <p className="text-sm font-medium text-rose-600">{t(locale, errorKey as never)}</p>}
              <button
                type="submit"
                className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                {configured ? t(locale, "signIn") : t(locale, "platformSetupButton")}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
