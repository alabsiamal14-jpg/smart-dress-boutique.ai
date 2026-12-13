"use client";

import {
  Boxes,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  Package,
  Percent,
  ReceiptText,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { otherLocale, t, type Locale } from "@/lib/i18n";
import { storePath } from "@/lib/paths";
import { cn } from "@/lib/cn";

export function AdminShell({
  storeSlug,
  storeName,
  locale,
  children,
}: {
  storeSlug: string;
  storeName: string;
  locale: Locale;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const root = `/admin/${storeSlug}`;
  const links = [
    { href: root, label: t(locale, "dashboard"), icon: LayoutDashboard, exact: true },
    { href: `${root}/products`, label: t(locale, "adminProducts"), icon: Package },
    { href: `${root}/categories`, label: t(locale, "adminCategories"), icon: Boxes },
    { href: `${root}/orders`, label: t(locale, "adminOrders"), icon: ReceiptText },
    { href: `${root}/promos`, label: t(locale, "adminPromos"), icon: Percent },
    { href: `${root}/settings`, label: t(locale, "adminSettings"), icon: Settings },
  ];
  const other = otherLocale(locale);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
      <aside className="lg:w-60 lg:shrink-0">
        <div className="rounded-3xl bg-white p-4 ring-1 ring-sand-200 lg:sticky lg:top-6">
          <p className="truncate px-2 font-display text-sm font-bold text-ink">{storeName}</p>
          <p className="px-2 text-xs text-ink-soft">{t(locale, "adminPanel")}</p>

          <nav className="no-scrollbar mt-4 flex gap-1 overflow-x-auto lg:flex-col">
            {links.map((link) => {
              const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium transition",
                    active ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-sand-100 hover:text-ink",
                  )}
                >
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 space-y-1 border-t border-sand-100 pt-4">
            <Link
              href={storePath(storeSlug, "ar")}
              target="_blank"
              className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-ink-soft transition hover:bg-sand-100 hover:text-ink"
            >
              <ExternalLink className="h-4 w-4" />
              {t(locale, "viewStore")}
            </Link>
            <a
              href={`/api/locale?to=${other}&admin=1&redirect=${encodeURIComponent(pathname)}`}
              className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-ink-soft transition hover:bg-sand-100 hover:text-ink"
            >
              <Globe className="h-4 w-4" />
              {other === "ar" ? "العربية" : "English"}
            </a>
            <form method="post" action={`/api/admin/${storeSlug}/auth`}>
              <input type="hidden" name="_action" value="logout" />
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-sm text-rose-600 transition hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                {t(locale, "signOut")}
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
