"use client";

import { AtSign, Camera, Globe, Mail, MapPin, MessageCircle, Phone, Share2, Users } from "lucide-react";
import Link from "next/link";
import { COLLECTIONS, collectionTitle } from "@/lib/collections";
import { socialUrl, whatsappUrl } from "@/lib/format";
import { pick, t } from "@/lib/i18n";
import type { Category } from "@/lib/types";
import { useStoreMeta } from "./store-provider";

const PAYMENT_METHODS = ["Mada", "Visa", "Mastercard", "Apple Pay", "COD"];

export function SiteFooter({ categories }: { categories: Category[] }) {
  const { base, locale, store } = useStoreMeta();
  const storeName = pick(locale, store.name, store.nameEn);
  const whatsapp = whatsappUrl(store.whatsapp, t(locale, "askWhatsapp"));
  const socials = [
    { key: "instagram", label: t(locale, "instagram"), href: socialUrl("instagram", store.instagram), icon: AtSign },
    { key: "facebook", label: t(locale, "facebook"), href: socialUrl("facebook", store.facebook), icon: Users },
    { key: "tiktok", label: t(locale, "tiktok"), href: socialUrl("tiktok", store.tiktok), icon: Share2 },
    { key: "snapchat", label: t(locale, "snapchat"), href: socialUrl("snapchat", store.snapchat), icon: Camera },
    { key: "xTwitter", label: t(locale, "xTwitter"), href: socialUrl("xTwitter", store.xTwitter), icon: Globe },
  ].filter((entry) => Boolean(entry.href));

  return (
    <footer className="mt-20 border-t border-sand-200 bg-brand-950 text-brand-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 font-display text-lg font-bold text-white">
              {storeName.trim().charAt(0)}
            </span>
            <span className="font-display text-lg font-bold text-white">{storeName}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-200/90">
            {pick(locale, store.tagline, store.taglineEn) || t(locale, "footerDesc")}
          </p>
          <ul className="mt-6 space-y-2 text-sm text-brand-200">
            {store.phone && (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gold-400" />
                <span dir="ltr">{store.phone}</span>
              </li>
            )}
            {whatsapp && (
              <li>
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 text-gold-400" />
                  <span>WhatsApp</span>
                </a>
              </li>
            )}
            {store.email && (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gold-400" />
                <span dir="ltr">{store.email}</span>
              </li>
            )}
            {store.address && (
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gold-400" />
                <span>{store.address}</span>
              </li>
            )}
          </ul>

          {socials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map((social) => (
                <a
                  key={social.key}
                  href={social.href as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  title={social.label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-900/80 text-brand-100 ring-1 ring-brand-800 transition hover:bg-brand-800 hover:text-white"
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-display text-sm font-bold text-white">{t(locale, "category")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`${base}/products?category=${category.slug}`}
                  className="text-brand-200 transition hover:text-white"
                >
                  {pick(locale, category.name, category.nameEn)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-display text-sm font-bold text-white">{t(locale, "collections")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {COLLECTIONS.map((collection) => (
              <li key={collection.slug}>
                <Link
                  href={`${base}/collections/${collection.slug}`}
                  className="text-brand-200 transition hover:text-white"
                >
                  {collectionTitle(collection, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="font-display text-sm font-bold text-white">{t(locale, "myAccount")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href={`${base}/orders`} className="text-brand-200 transition hover:text-white">
                {t(locale, "trackOrder")}
              </Link>
            </li>
            <li>
              <Link href={`${base}/wishlist`} className="text-brand-200 transition hover:text-white">
                {t(locale, "wishlist")}
              </Link>
            </li>
            <li>
              <Link href={`${base}/products`} className="text-brand-200 transition hover:text-white">
                {t(locale, "allProducts")}
              </Link>
            </li>
            <li>
              <Link href={`${base}/checkout`} className="text-brand-200 transition hover:text-white">
                {t(locale, "checkout")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-brand-300 sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()} {storeName}. {t(locale, "rights")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {PAYMENT_METHODS.map((method) => (
              <span
                key={method}
                className="rounded-lg bg-brand-900/80 px-2.5 py-1 text-[11px] font-medium text-brand-100 ring-1 ring-brand-800"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
