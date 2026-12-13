import type { ReactNode } from "react";
import { StoreShell } from "@/components/store-shell";
import { getCategories } from "@/lib/catalog";
import { getStoreContext } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ storeSlug: string; locale: string }>;
}) {
  const { storeSlug, locale: localeParam } = await params;
  const { store, locale, tenantHost } = await getStoreContext(storeSlug, localeParam);
  const categories = await getCategories(store.id);

  return (
    <StoreShell
      store={store}
      storeKey={storeSlug}
      locale={locale}
      tenantHost={tenantHost}
      categories={categories}
    >
      {children}
    </StoreShell>
  );
}
