"use client";

import { Clock, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { t, type DictKey } from "@/lib/i18n";
import type { ProductWithCategory } from "@/lib/types";
import { ProductGrid } from "./product-card";
import { useStoreMeta } from "./store-provider";
import { cn } from "./ui";

export function Countdown() {
  const { locale } = useStoreMeta();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      setSecondsLeft(Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000)));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  const parts =
    secondsLeft === null
      ? ["--", "--", "--"]
      : [
          String(Math.floor(secondsLeft / 3600)).padStart(2, "0"),
          String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0"),
          String(secondsLeft % 60).padStart(2, "0"),
        ];
  const labels = [t(locale, "hours"), t(locale, "minutes"), t(locale, "seconds")];

  return (
    <div className="inline-flex items-center gap-3 rounded-full bg-white px-4 py-2 shadow-soft ring-1 ring-sand-200">
      <Clock className="h-4 w-4 text-rose-600" />
      <span className="text-xs font-medium text-ink-soft">{t(locale, "endsIn")}</span>
      <div className="flex items-center gap-1.5" dir="ltr">
        {parts.map((part, index) => (
          <span key={labels[index]} className="flex items-center gap-1.5">
            <span className="min-w-8 rounded-lg bg-ink px-1.5 py-1 text-center font-display text-sm font-bold text-white tabular-nums">
              {part}
            </span>
            {index < 2 && <span className="text-xs font-bold text-ink-soft">:</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

type Tab = { id: string; labelKey: DictKey; products: ProductWithCategory[] };

export function ProductTabs({ tabs }: { tabs: Tab[] }) {
  const { locale } = useStoreMeta();
  const [active, setActive] = useState(tabs[0]?.id);
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  if (!current) return null;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition",
              tab.id === current.id
                ? "bg-brand-700 text-white shadow-soft"
                : "bg-white text-ink-soft ring-1 ring-sand-200 hover:text-ink",
            )}
          >
            {t(locale, tab.labelKey)}
          </button>
        ))}
      </div>
      <div key={current.id} className="animate-fade-up mt-6">
        <ProductGrid products={current.products} />
      </div>
    </div>
  );
}

export function NewsletterForm() {
  const { locale } = useStoreMeta();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.includes("@")) return;
    setDone(true);
    setEmail("");
  }

  if (done) {
    return (
      <p className="rounded-2xl bg-white/10 px-5 py-3 text-sm font-medium text-white ring-1 ring-white/20">
        {t(locale, "subscribed")}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder={t(locale, "emailPlaceholder")}
        aria-label={t(locale, "emailPlaceholder")}
        className="h-12 flex-1 rounded-full bg-white/95 px-5 text-sm text-ink outline-none ring-1 ring-transparent placeholder:text-ink-soft focus:ring-gold-300"
      />
      <button
        type="submit"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold-400 px-6 text-sm font-bold text-ink transition hover:bg-gold-300"
      >
        <Send className="h-4 w-4" />
        {t(locale, "subscribe")}
      </button>
    </form>
  );
}
