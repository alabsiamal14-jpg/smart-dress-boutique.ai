"use client";

import { MessageCircle } from "lucide-react";
import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
import { whatsappUrl } from "@/lib/format";
import { dirOf, pick, t, type Locale } from "@/lib/i18n";
import { publicBase } from "@/lib/paths";
import type { PriceMode } from "@/lib/pricing";
import { themeVars } from "@/lib/theme";
import type { Category, Store } from "@/lib/types";
import { CartDrawer } from "./cart-drawer";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { StoreProvider, type StoreMeta } from "./store-provider";

function LocaleSync({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
  }, [locale]);
  return null;
}

/**
 * Client shell for one store: applies the merchant's colours, the locale
 * direction, and provides cart / wishlist state scoped to that store.
 */
export function StoreShell({
  store,
  storeKey,
  locale,
  tenantHost,
  categories,
  children,
}: {
  store: Store;
  storeKey: string;
  locale: Locale;
  tenantHost: boolean;
  categories: Category[];
  children: ReactNode;
}) {
  const meta = useMemo<StoreMeta>(
    () => ({
      store,
      storeKey,
      locale,
      base: publicBase(storeKey, locale, tenantHost),
      api: `/api/s/${storeKey}`,
      currency: store.currency,
      priceMode: (store.priceMode as PriceMode) ?? "both",
    }),
    [store, storeKey, locale, tenantHost],
  );

  const vars = useMemo(
    () => themeVars(store.primaryColor, store.accentColor),
    [store.primaryColor, store.accentColor],
  );

  const greeting = `${t(locale, "askWhatsapp")} — ${pick(locale, store.name, store.nameEn)}`;
  const whatsapp = whatsappUrl(store.whatsapp, greeting);

  return (
    <div
      dir={dirOf(locale)}
      lang={locale}
      style={vars as CSSProperties}
      className="flex min-h-screen flex-col"
    >
      <LocaleSync locale={locale} />
      <StoreProvider key={`${store.id}:${locale}`} meta={meta}>
        <SiteHeader categories={categories} />
        <main className="flex-1">{children}</main>
        <SiteFooter categories={categories} />
        <CartDrawer />
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lift transition hover:scale-105"
          >
            <MessageCircle className="h-7 w-7" />
          </a>
        )}
      </StoreProvider>
    </div>
  );
}
