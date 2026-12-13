import { Globe } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getPreferredLocale } from "@/lib/auth";
import { dirOf, otherLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const locale = await getPreferredLocale();
  const other = otherLocale(locale);

  return (
    <div dir={dirOf(locale)} lang={locale} className="flex min-h-screen flex-col">
      <header className="border-b border-sand-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 font-display text-lg font-bold text-white">
              ج
            </span>
            <span className="font-display text-base font-bold text-ink sm:text-lg">
              {t(locale, "platformTitle")}
            </span>
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <a
              href={`/api/locale?to=${other}&redirect=/`}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-ink-soft transition hover:bg-sand-100 hover:text-ink"
            >
              <Globe className="h-4 w-4" />
              {other === "ar" ? "العربية" : "English"}
            </a>
            <Link
              href="/platform"
              className="rounded-full bg-brand-700 px-4 py-2 font-semibold text-white transition hover:bg-brand-800"
            >
              {t(locale, "platformLogin")}
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-sand-200 py-8 text-center text-xs text-ink-soft">
        © {new Date().getFullYear()} — {t(locale, "platformTitle")}
      </footer>
    </div>
  );
}
