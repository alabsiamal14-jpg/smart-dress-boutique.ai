"use client";

import {
  Globe,
  Heart,
  Menu,
  MessageCircle,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { formatPrice, whatsappUrl } from "@/lib/format";
import { otherLocale, pick, t } from "@/lib/i18n";
import type { Category, ProductWithCategory } from "@/lib/types";
import { useStore, useStoreMeta } from "./store-provider";
import { ProductImage, cn } from "./ui";

export function SiteHeader({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { base, locale, store, currency, api } = useStoreMeta();
  const { itemCount, openCart, wishlist } = useStore();

  const [announcement, setAnnouncement] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ term: string; items: ProductWithCategory[] } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const storeName = pick(locale, store.name, store.nameEn);
  const other = otherLocale(locale);
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
  const localeHref = `/api/locale?to=${other}&redirect=${encodeURIComponent(
    `${base.replace(/\/(ar|en)$/, `/${other}`)}${rest}` || "/",
  )}`;
  const whatsapp = whatsappUrl(store.whatsapp, `${t(locale, "askWhatsapp")} — ${storeName}`);

  const announcements = useMemo(() => {
    const custom = pick(locale, store.announcement, store.announcementEn);
    return [
      custom,
      t(locale, "freeShippingAnnouncement", {
        amount: formatPrice(store.freeShippingThreshold, currency, locale),
      }),
      t(locale, "wholesaleAnnouncement", { n: 10 }),
    ].filter(Boolean);
  }, [locale, store.announcement, store.announcementEn, store.freeShippingThreshold, currency]);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncement((prev) => (prev + 1) % Math.max(1, announcements.length));
    }, 4500);
    return () => clearInterval(timer);
  }, [announcements.length]);

  useEffect(() => {
    // Close overlays after navigation (state must follow the route).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`${api}/products?q=${encodeURIComponent(term)}&perPage=5`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          setResults({ term, items: Array.isArray(data?.items) ? data.items : [] });
        })
        .catch(() => undefined);
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, api]);

  const searching = term.length >= 2 && results?.term !== term;
  const matches = term.length >= 2 && results?.term === term ? results.items : [];

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(term ? `${base}/products?q=${encodeURIComponent(term)}` : `${base}/products`);
  }

  return (
    <header className="sticky top-0 z-40 w-full">
      {announcements.length > 0 && (
        <div className="bg-brand-900 text-brand-50">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-center px-4 text-xs sm:text-sm">
            <p key={announcement} className="animate-fade-up truncate font-medium">
              {announcements[announcement % announcements.length]}
            </p>
          </div>
        </div>
      )}

      <div className="border-b border-sand-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-sand-100 lg:hidden"
            aria-label={t(locale, "openMenu")}
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href={base} className="flex shrink-0 items-center gap-2.5">
            {store.logo ? (
              <span className="h-10 w-10 overflow-hidden rounded-2xl bg-sand-100 ring-1 ring-sand-200">
                <ProductImage src={store.logo} alt={storeName} className="h-full w-full object-cover" />
              </span>
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 font-display text-lg font-bold text-white shadow-soft">
                {storeName.trim().charAt(0)}
              </span>
            )}
            <span className="flex flex-col">
              <span className="font-display text-base font-bold leading-tight text-ink sm:text-lg">
                {storeName}
              </span>
              <span className="hidden max-w-56 truncate text-[11px] text-ink-soft sm:block">
                {pick(locale, store.tagline, store.taglineEn)}
              </span>
            </span>
          </Link>

          <div ref={searchRef} className="relative mx-auto hidden flex-1 md:block md:max-w-md lg:max-w-xl">
            <form onSubmit={submitSearch} className="relative">
              <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder={t(locale, "searchPlaceholder")}
                aria-label={t(locale, "searchPlaceholder")}
                className="h-11 w-full rounded-full bg-sand-100/80 ps-11 pe-4 text-sm outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-brand-500"
              />
            </form>

            {searchOpen && term.length >= 2 && (
              <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-3xl bg-white shadow-lift ring-1 ring-sand-200">
                {searching && (
                  <p className="px-4 py-4 text-sm text-ink-soft">{t(locale, "searching")}</p>
                )}
                {!searching && matches.length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-ink-soft">{t(locale, "noResults")}</p>
                )}
                {!searching && matches.length > 0 && (
                  <ul className="divide-y divide-sand-100">
                    {matches.map((product) => (
                      <li key={product.id}>
                        <Link
                          href={`${base}/products/${product.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 transition hover:bg-sand-50"
                        >
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sand-100">
                            <ProductImage
                              src={product.images[0] ?? ""}
                              alt={pick(locale, product.name, product.nameEn)}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink">
                              {pick(locale, product.name, product.nameEn)}
                            </p>
                            <p className="truncate text-xs text-ink-soft">
                              {pick(locale, product.category.name, product.category.nameEn)} • {product.brand}
                            </p>
                          </div>
                          <span className="font-display text-sm font-bold text-brand-700">
                            {formatPrice(product.price, currency, locale)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href={`${base}/products?q=${encodeURIComponent(term)}`}
                  onClick={() => setSearchOpen(false)}
                  className="block bg-sand-50 px-4 py-3 text-center text-sm font-semibold text-brand-700 transition hover:bg-sand-100"
                >
                  {t(locale, "viewAllResults")}
                </Link>
              </div>
            )}
          </div>

          <div className="ms-auto flex items-center gap-1 sm:gap-1.5 md:ms-0">
            <a
              href={localeHref}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-soft transition hover:bg-sand-100 hover:text-ink"
              aria-label="Language"
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">{other === "ar" ? "العربية" : "English"}</span>
            </a>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-10 w-10 items-center justify-center rounded-full text-[#1fa855] transition hover:bg-sand-100 sm:inline-flex"
                aria-label="WhatsApp"
              >
                <MessageCircle className="h-5 w-5" />
              </a>
            )}
            <Link
              href={`${base}/orders`}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-sand-100 sm:inline-flex"
              aria-label={t(locale, "myOrders")}
              title={t(locale, "myOrders")}
            >
              <ReceiptText className="h-5 w-5" />
            </Link>
            <Link
              href={`${base}/wishlist`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-sand-100"
              aria-label={t(locale, "wishlist")}
              title={t(locale, "wishlist")}
            >
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 end-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-ink">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={openCart}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-700 px-3.5 text-white shadow-soft transition hover:bg-brand-800"
              aria-label={t(locale, "cart")}
            >
              <ShoppingBag className="h-5 w-5" />
              <span className="font-display text-sm font-bold">{itemCount}</span>
            </button>
          </div>
        </div>

        <div className="px-4 pb-3 md:hidden">
          <form onSubmit={submitSearch} className="relative">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t(locale, "searchPlaceholder")}
              aria-label={t(locale, "searchPlaceholder")}
              className="h-10 w-full rounded-full bg-sand-100/80 ps-11 pe-4 text-sm outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-brand-500"
            />
          </form>
        </div>

        <nav className="hidden border-t border-sand-100 lg:block" aria-label="Categories">
          <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
            <Link
              href={`${base}/products`}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition",
                pathname === `${base}/products`
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink hover:bg-sand-100",
              )}
            >
              {t(locale, "allProducts")}
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`${base}/products?category=${category.slug}`}
                className="shrink-0 rounded-full px-3 py-1.5 text-sm text-ink-soft transition hover:bg-sand-100 hover:text-ink"
              >
                {pick(locale, category.name, category.nameEn)}
              </Link>
            ))}
            <span className="mx-2 h-4 w-px shrink-0 bg-sand-200" />
            <Link
              href={`${base}/collections/deals`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t(locale, "deals")}
            </Link>
          </div>
        </nav>
      </div>

      {/* Mobile navigation */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className={cn(
            "absolute inset-0 bg-ink/40 backdrop-blur-xs transition-opacity duration-300",
            menuOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          className={cn(
            "absolute inset-y-0 start-0 flex w-80 max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-300",
            menuOpen ? "translate-x-0" : "rtl:translate-x-full ltr:-translate-x-full",
          )}
        >
          <div className="flex items-center justify-between border-b border-sand-100 px-5 py-4">
            <span className="font-display text-base font-bold text-ink">{storeName}</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-sand-100"
              aria-label={t(locale, "close")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <ul className="space-y-1">
              {[
                { href: base, label: t(locale, "home") },
                { href: `${base}/products`, label: t(locale, "allProducts") },
                { href: `${base}/collections/deals`, label: t(locale, "deals") },
                { href: `${base}/collections/economy`, label: t(locale, "segmentEconomy") },
                { href: `${base}/collections/mid`, label: t(locale, "segmentMid") },
                { href: `${base}/collections/premium`, label: t(locale, "segmentPremium") },
                { href: `${base}/orders`, label: t(locale, "myOrders") },
                { href: `${base}/wishlist`, label: t(locale, "wishlist") },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "block rounded-2xl px-3 py-2.5 text-sm font-medium transition",
                      pathname === link.href ? "bg-brand-50 text-brand-700" : "text-ink hover:bg-sand-100",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mb-2 mt-6 text-xs font-semibold text-ink-soft">{t(locale, "category")}</p>
            <ul className="space-y-1">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`${base}/products?category=${category.slug}`}
                    className="block rounded-2xl px-3 py-2 text-sm text-ink-soft transition hover:bg-sand-100 hover:text-ink"
                  >
                    {pick(locale, category.name, category.nameEn)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-sand-100 p-5 text-xs text-ink-soft">
            {store.phone && <p dir="ltr">{store.phone}</p>}
            <a href={localeHref} className="mt-2 inline-flex items-center gap-1.5 font-semibold text-ink">
              <Globe className="h-3.5 w-3.5" />
              {other === "ar" ? "العربية" : "English"}
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
