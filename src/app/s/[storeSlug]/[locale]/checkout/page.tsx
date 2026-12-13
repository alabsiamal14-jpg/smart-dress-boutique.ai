"use client";

import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CreditCard,
  Loader2,
  Lock,
  ShoppingBag,
  Smartphone,
  Tag,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore, useStoreMeta } from "@/components/store-provider";
import { ProductImage, cn } from "@/components/ui";
import { SAUDI_CITIES, formatPrice, piecesLabel } from "@/lib/format";
import { t, type DictKey } from "@/lib/i18n";
import { round2 } from "@/lib/pricing";

const PAYMENT_METHODS = [
  { id: "mada", title: "payMada", description: "payMadaDesc", icon: CreditCard },
  { id: "card", title: "payCard", description: "payCardDesc", icon: CreditCard },
  { id: "applepay", title: "payApple", description: "payAppleDesc", icon: Smartphone },
  { id: "cod", title: "payCod", description: "payCodDesc", icon: Banknote },
  { id: "bank", title: "payBank", description: "payBankDesc", icon: Building2 },
] as const;

type CustomerForm = { name: string; phone: string; email: string; city: string; address: string; notes: string };
type CardForm = { holder: string; number: string; expiry: string; cvv: string };

export default function StoreCheckoutPage() {
  const router = useRouter();
  const { base, locale, currency, api, store } = useStoreMeta();
  const { hydrated, items, lines, subtotal, savings, shipping, clearCart, notify } = useStore();

  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState<CustomerForm>({
    name: "",
    phone: "",
    email: "",
    city: "",
    address: "",
    notes: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("mada");
  const [card, setCard] = useState<CardForm>({ holder: "", number: "", expiry: "", cvv: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discount: number; label: string } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [demoCodes, setDemoCodes] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const discount = promo?.discount ?? 0;
  const total = round2(subtotal - discount + shipping);

  useEffect(() => {
    fetch(`${api}/promo`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setDemoCodes(Array.isArray(data?.codes) ? data.codes : []))
      .catch(() => undefined);
  }, [api]);

  function updateCustomer(field: keyof CustomerForm, value: string) {
    setCustomer((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validateStep1(): boolean {
    const next: Record<string, string> = {};
    if (customer.name.trim().length < 3) next.name = t(locale, "errFullName");
    if (!/^(05\d{8}|\+?9665\d{8})$/.test(customer.phone.replace(/[\s-]/g, ""))) {
      next.phone = t(locale, "errPhone");
    }
    if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      next.email = t(locale, "errEmail");
    }
    if (!customer.city) next.city = t(locale, "errCity");
    if (customer.address.trim().length < 5) next.address = t(locale, "errAddress");
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateStep2(): boolean {
    const next: Record<string, string> = {};
    if (paymentMethod === "mada" || paymentMethod === "card") {
      if (card.holder.trim().length < 3) next.holder = t(locale, "errHolder");
      if (card.number.replace(/\s/g, "").length !== 16) next.number = t(locale, "errCardNumber");
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) next.expiry = t(locale, "errExpiry");
      if (!/^\d{3,4}$/.test(card.cvv)) next.cvv = t(locale, "errCvv");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep((prev) => Math.min(3, prev + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleApplyPromo() {
    setPromoError("");
    const response = await fetch(`${api}/promo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: promoInput, subtotal }),
    }).catch(() => null);
    const data = response ? await response.json().catch(() => null) : null;
    if (!response?.ok || !data) {
      setPromo(null);
      setPromoError(t(locale, "errGeneric"));
      return;
    }
    if (data.error === "MIN_SUBTOTAL") {
      setPromo(null);
      setPromoError(t(locale, "errPromoMin", { amount: formatPrice(data.min ?? 0, currency, locale) }));
      return;
    }
    if (data.error) {
      setPromo(null);
      setPromoError(t(locale, "errPromoInvalid"));
      return;
    }
    setPromo({ code: data.code, discount: data.discount, label: data.label });
    setPromoInput("");
  }

  async function placeOrder() {
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch(`${api}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          paymentMethod,
          promoCode: promo?.code,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            options: item.options,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setSubmitError(data.error ?? t(locale, "errOrder"));
        return;
      }

      try {
        const key = `jumla.orders.v1.${store.id}`;
        const previous = JSON.parse(localStorage.getItem(key) ?? "[]");
        const list = Array.isArray(previous) ? previous : [];
        localStorage.setItem(
          key,
          JSON.stringify([{ orderNumber: data.orderNumber, total: data.total }, ...list].slice(0, 10)),
        );
      } catch {
        // ignore storage errors
      }

      clearCart();
      notify(t(locale, "orderSuccessTitle"));
      router.push(`${base}/orders/${data.orderNumber}?new=1`);
    } catch {
      setSubmitError(t(locale, "errConnection"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto flex max-w-3xl items-center justify-center px-4 py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sand-100 text-sand-300">
          <ShoppingBag className="h-9 w-9" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-ink">{t(locale, "emptyCartTitle")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t(locale, "emptyCartDesc")}</p>
        <Link
          href={`${base}/products`}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          {t(locale, "browseProducts")}
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const steps = [t(locale, "stepShipping"), t(locale, "stepPayment"), t(locale, "stepReview")];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{t(locale, "checkoutTitle")}</h1>

      <ol className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
        {steps.map((label, index) => {
          const id = index + 1;
          const done = step > id;
          const active = step === id;
          return (
            <li
              key={label}
              className={cn(
                "flex items-center gap-3 rounded-2xl p-3 ring-1 transition",
                active ? "bg-white ring-brand-300" : done ? "bg-brand-50 ring-brand-200" : "bg-white/60 ring-sand-200",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                  done || active ? "bg-brand-700 text-white" : "bg-sand-100 text-ink-soft",
                )}
              >
                {done ? <Check className="h-4 w-4" /> : id}
              </span>
              <span
                className={cn(
                  "truncate font-display text-xs font-bold sm:text-sm",
                  active || done ? "text-ink" : "text-ink-soft",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {step === 1 && (
            <section className="rounded-3xl bg-white p-6 ring-1 ring-sand-200 sm:p-8">
              <h2 className="font-display text-lg font-bold text-ink">{t(locale, "stepShipping")}</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field
                  label={t(locale, "fullName")}
                  value={customer.name}
                  onChange={(value) => updateCustomer("name", value)}
                  error={errors.name}
                  autoComplete="name"
                />
                <Field
                  label={t(locale, "phone")}
                  value={customer.phone}
                  onChange={(value) => updateCustomer("phone", value)}
                  error={errors.phone}
                  placeholder="05XXXXXXXX"
                  type="tel"
                  autoComplete="tel"
                  dir="ltr"
                />
                <Field
                  label={`${t(locale, "email")} (${t(locale, "optional")})`}
                  value={customer.email}
                  onChange={(value) => updateCustomer("email", value)}
                  error={errors.email}
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                    {t(locale, "city")}
                  </label>
                  <select
                    value={customer.city}
                    onChange={(event) => updateCustomer("city", event.target.value)}
                    className={cn(
                      "h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm text-ink outline-none ring-1 focus:ring-brand-500",
                      errors.city ? "ring-rose-300" : "ring-sand-200",
                    )}
                  >
                    <option value="">{t(locale, "chooseCity")}</option>
                    {SAUDI_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {errors.city && <p className="mt-1 text-xs font-medium text-rose-600">{errors.city}</p>}
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                  {t(locale, "address")}
                </label>
                <input
                  type="text"
                  value={customer.address}
                  onChange={(event) => updateCustomer("address", event.target.value)}
                  placeholder={t(locale, "addressPlaceholder")}
                  autoComplete="street-address"
                  className={cn(
                    "h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 focus:ring-brand-500",
                    errors.address ? "ring-rose-300" : "ring-sand-200",
                  )}
                />
                {errors.address && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.address}</p>
                )}
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                  {t(locale, "notes")} ({t(locale, "optional")})
                </label>
                <textarea
                  rows={3}
                  value={customer.notes}
                  onChange={(event) => updateCustomer("notes", event.target.value)}
                  placeholder={t(locale, "notesPlaceholder")}
                  className="w-full rounded-2xl bg-sand-50 p-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                />
              </div>

              <button
                type="button"
                onClick={goNext}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                {t(locale, "continueToPayment")}
                <ArrowLeft className="h-4 w-4" />
              </button>
            </section>
          )}

          {step === 2 && (
            <section className="rounded-3xl bg-white p-6 ring-1 ring-sand-200 sm:p-8">
              <h2 className="font-display text-lg font-bold text-ink">{t(locale, "paymentMethod")}</h2>

              <div className="mt-5 space-y-3">
                {PAYMENT_METHODS.map((method) => {
                  const active = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      className={cn(
                        "flex w-full items-center gap-4 rounded-2xl p-4 text-start ring-1 transition",
                        active ? "bg-brand-50/70 ring-brand-400" : "bg-white ring-sand-200 hover:bg-sand-50",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                          active ? "bg-brand-700 text-white" : "bg-sand-100 text-ink-soft",
                        )}
                      >
                        <method.icon className="h-5 w-5" />
                      </span>
                      <span className="flex-1">
                        <span className="block font-display text-sm font-bold text-ink">
                          {t(locale, method.title)}
                        </span>
                        <span className="block text-xs text-ink-soft">{t(locale, method.description)}</span>
                      </span>
                      <span
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-full ring-1",
                          active ? "bg-brand-600 text-white ring-brand-600" : "ring-sand-300",
                        )}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === "mada" || paymentMethod === "card") && (
                <div className="mt-5 rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200">
                  <p className="mb-4 flex items-center gap-2 text-xs text-ink-soft">
                    <Lock className="h-3.5 w-3.5 text-brand-600" />
                    {t(locale, "cardNote")}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label={t(locale, "cardHolder")}
                      value={card.holder}
                      onChange={(value) => {
                        setCard((prev) => ({ ...prev, holder: value }));
                        setErrors((prev) => ({ ...prev, holder: "" }));
                      }}
                      error={errors.holder}
                    />
                    <Field
                      label={t(locale, "cardNumber")}
                      value={card.number}
                      onChange={(value) => {
                        const digits = value.replace(/\D/g, "").slice(0, 16);
                        setCard((prev) => ({ ...prev, number: digits.replace(/(\d{4})(?=\d)/g, "$1 ") }));
                        setErrors((prev) => ({ ...prev, number: "" }));
                      }}
                      error={errors.number}
                      placeholder="0000 0000 0000 0000"
                      dir="ltr"
                      inputMode="numeric"
                    />
                    <Field
                      label={t(locale, "expiry")}
                      value={card.expiry}
                      onChange={(value) => {
                        const digits = value.replace(/\D/g, "").slice(0, 4);
                        setCard((prev) => ({
                          ...prev,
                          expiry: digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits,
                        }));
                        setErrors((prev) => ({ ...prev, expiry: "" }));
                      }}
                      error={errors.expiry}
                      placeholder="MM/YY"
                      dir="ltr"
                      inputMode="numeric"
                    />
                    <Field
                      label={t(locale, "cvv")}
                      value={card.cvv}
                      onChange={(value) => {
                        setCard((prev) => ({ ...prev, cvv: value.replace(/\D/g, "").slice(0, 4) }));
                        setErrors((prev) => ({ ...prev, cvv: "" }));
                      }}
                      error={errors.cvv}
                      placeholder="123"
                      dir="ltr"
                      inputMode="numeric"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === "bank" && (
                <p className="mt-5 rounded-2xl bg-sand-50 p-4 text-xs leading-relaxed text-ink-soft ring-1 ring-sand-200">
                  {t(locale, "bankNote")}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-full bg-sand-100 px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-sand-200"
                >
                  <ArrowRight className="h-4 w-4" />
                  {t(locale, "back")}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-800"
                >
                  {t(locale, "reviewOrder")}
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-4">
              <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink">{t(locale, "deliveryAddress")}</h2>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-semibold text-brand-700 hover:underline"
                  >
                    {t(locale, "edit")}
                  </button>
                </div>
                <dl className="mt-3 space-y-1.5 text-sm text-ink-soft">
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-ink">{t(locale, "fullName")}:</dt>
                    <dd>{customer.name}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-ink">{t(locale, "phone")}:</dt>
                    <dd dir="ltr">{customer.phone}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-ink">{t(locale, "city")}:</dt>
                    <dd>{customer.city}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-24 shrink-0 text-ink">{t(locale, "address")}:</dt>
                    <dd>{customer.address}</dd>
                  </div>
                  {customer.notes && (
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-ink">{t(locale, "notes")}:</dt>
                      <dd>{customer.notes}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink">{t(locale, "paymentMethod")}</h2>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-semibold text-brand-700 hover:underline"
                  >
                    {t(locale, "edit")}
                  </button>
                </div>
                <p className="mt-3 text-sm text-ink-soft">
                  {t(locale, PAYMENT_METHODS.find((method) => method.id === paymentMethod)?.title ?? "payMada")}
                  {(paymentMethod === "mada" || paymentMethod === "card") && card.number && (
                    <span dir="ltr" className="ms-2 text-ink">
                      •••• {card.number.replace(/\s/g, "").slice(-4)}
                    </span>
                  )}
                </p>
              </div>

              <div className="rounded-3xl bg-white p-6 ring-1 ring-sand-200">
                <h2 className="font-display text-base font-bold text-ink">
                  {t(locale, "products")} ({piecesLabel(lines.reduce((sum, line) => sum + line.quantity, 0), locale)})
                </h2>
                <ul className="mt-4 divide-y divide-sand-100">
                  {lines.map((line) => (
                    <li key={line.key} className="flex items-center gap-3 py-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-sand-100">
                        <ProductImage src={line.image} alt={line.name} className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{line.name}</p>
                        <p className="text-xs text-ink-soft">
                          {line.quantity} × {formatPrice(line.unitPrice, currency, locale)}
                        </p>
                      </div>
                      <span className="font-display text-sm font-bold text-ink">
                        {formatPrice(line.lineTotal, currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {submitError && (
                <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
                  {submitError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-sand-100 px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-sand-200"
                >
                  <ArrowRight className="h-4 w-4" />
                  {t(locale, "back")}
                </button>
                <button
                  type="button"
                  onClick={placeOrder}
                  disabled={submitting}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-700 px-7 py-4 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-800 disabled:opacity-60 sm:flex-none"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  {t(locale, "placeOrder", { total: formatPrice(total, currency, locale) })}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-36 rounded-3xl bg-white p-6 ring-1 ring-sand-200">
            <h2 className="font-display text-base font-bold text-ink">{t(locale, "invoiceSummary")}</h2>

            <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pe-1">
              {lines.map((line) => (
                <li key={line.key} className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-sand-100">
                    <ProductImage src={line.image} alt={line.name} className="h-full w-full object-cover" />
                    <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">
                      {line.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{line.name}</p>
                    <p className="text-xs text-ink-soft">
                      {formatPrice(line.unitPrice, currency, locale)} {t(locale, "perPiece")}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink">
                    {formatPrice(line.lineTotal, currency, locale)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-sand-100 pt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                <Tag className="h-3.5 w-3.5 text-brand-600" />
                {t(locale, "promoCode")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(event) => setPromoInput(event.target.value)}
                  placeholder={t(locale, "promoPlaceholder")}
                  dir="ltr"
                  className="h-11 flex-1 rounded-2xl bg-sand-50 px-4 text-sm uppercase outline-none ring-1 ring-sand-200 focus:ring-brand-500"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="rounded-2xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink/90"
                >
                  {t(locale, "apply")}
                </button>
              </div>
              {promoError && <p className="mt-1.5 text-xs font-medium text-rose-600">{promoError}</p>}
              {promo && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-brand-700">
                  <Check className="h-3.5 w-3.5" />
                  {promo.code} ({promo.label})
                </p>
              )}
              {demoCodes.length > 0 && (
                <p className="mt-2 text-[11px] text-ink-soft">
                  {t(locale, "promoAvailable", { codes: demoCodes.join(" • ") })}
                </p>
              )}
            </div>

            <dl className="mt-5 space-y-2 border-t border-sand-100 pt-4 text-sm">
              <div className="flex justify-between text-ink-soft">
                <dt>{t(locale, "subtotal")}</dt>
                <dd className="font-medium text-ink">{formatPrice(subtotal, currency, locale)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-rose-700">
                  <dt>{t(locale, "savedWholesale", { amount: "" }).trim()}</dt>
                  <dd className="font-medium">-{formatPrice(savings, currency, locale)}</dd>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-brand-700">
                  <dt>{t(locale, "discount")}</dt>
                  <dd className="font-medium">-{formatPrice(discount, currency, locale)}</dd>
                </div>
              )}
              <div className="flex justify-between text-ink-soft">
                <dt className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-brand-600" />
                  {t(locale, "shipping")}
                </dt>
                <dd className="font-medium text-ink">
                  {shipping === 0 ? t(locale, "free") : formatPrice(shipping, currency, locale)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-sand-100 pt-3">
                <dt className="font-display text-base font-bold text-ink">{t(locale, "total")}</dt>
                <dd className="font-display text-xl font-bold text-brand-700">
                  {formatPrice(total, currency, locale)}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-[11px] leading-relaxed text-ink-soft">{t(locale, "vatNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
  autoComplete,
  dir,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  dir?: "ltr" | "rtl";
  inputMode?: "numeric" | "text";
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-ink-soft">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        dir={dir}
        inputMode={inputMode}
        className={cn(
          "h-12 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 focus:ring-brand-500",
          error ? "ring-rose-300" : "ring-sand-200",
        )}
      />
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export type CheckoutDictKey = DictKey;
