import { Power, Trash2 } from "lucide-react";
import { getAdminLocale, requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { listPromos } from "@/lib/promos";

export const dynamic = "force-dynamic";

export default async function AdminPromosPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const [{ storeSlug }, query] = await Promise.all([params, searchParams]);
  const { store } = await requireAdmin(storeSlug);
  const locale = await getAdminLocale();
  const promos = await listPromos(store.id);
  const action = `/api/admin/${storeSlug}/promos`;

  const input =
    "h-11 w-full rounded-2xl bg-sand-50 px-4 text-sm outline-none ring-1 ring-sand-200 focus:ring-brand-500";
  const label = "mb-1 block text-xs font-semibold text-ink-soft";

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold text-ink">{t(locale, "adminPromos")}</h1>

      {query.saved && (
        <p className="rounded-2xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
          {t(locale, "saved")}
        </p>
      )}
      {query.error && (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {t(locale, query.error === "exists" ? "errPromoExists" : "errPromoInvalid")}
        </p>
      )}

      <form method="post" action={action} className="rounded-3xl bg-white p-5 ring-1 ring-sand-200">
        <input type="hidden" name="_action" value="save" />
        <h2 className="font-display text-base font-bold text-ink">{t(locale, "addPromo")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={label}>{t(locale, "promoCode")} *</label>
            <input name="code" required minLength={3} maxLength={20} dir="ltr" placeholder="SUMMER15" className={`${input} uppercase`} />
          </div>
          <div>
            <label className={label}>{t(locale, "promoType")}</label>
            <select name="type" defaultValue="percent" className={input}>
              <option value="percent">{t(locale, "promoPercent")}</option>
              <option value="fixed">{t(locale, "promoFixed")}</option>
            </select>
          </div>
          <div>
            <label className={label}>{t(locale, "promoValue")} *</label>
            <input type="number" name="value" required min={0.01} step="0.01" dir="ltr" className={input} />
          </div>
          <div>
            <label className={label}>{t(locale, "promoMinSubtotal")}</label>
            <input type="number" name="minSubtotal" min={0} step="0.01" defaultValue={0} dir="ltr" className={input} />
          </div>
        </div>
        <button
          type="submit"
          className="mt-4 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          {t(locale, "addPromo")}
        </button>
      </form>

      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand-50 text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 text-start">{t(locale, "promoCode")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "promoValue")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "promoMinSubtotal")}</th>
                <th className="px-4 py-3 text-start">{t(locale, "status")}</th>
                <th className="px-4 py-3 text-end" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {promos.map((promo) => (
                <tr key={promo.id}>
                  <td className="px-4 py-3 font-semibold text-ink" dir="ltr">
                    {promo.code}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {promo.type === "percent"
                      ? `${promo.value}%`
                      : formatPrice(promo.value, store.currency, locale)}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {formatPrice(promo.minSubtotal, store.currency, locale)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        promo.isActive
                          ? "rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700"
                          : "rounded-full bg-sand-100 px-2.5 py-1 text-xs font-semibold text-ink-soft"
                      }
                    >
                      {promo.isActive ? t(locale, "active") : t(locale, "deactivate")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <form method="post" action={action}>
                        <input type="hidden" name="_action" value="toggle" />
                        <input type="hidden" name="id" value={promo.id} />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-sand-100 hover:text-ink"
                          aria-label={promo.isActive ? t(locale, "deactivate") : t(locale, "activate")}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                      </form>
                      <form method="post" action={action}>
                        <input type="hidden" name="_action" value="delete" />
                        <input type="hidden" name="id" value={promo.id} />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-rose-50 hover:text-rose-600"
                          aria-label={t(locale, "delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {promos.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">{t(locale, "noData")}</p>
        )}
      </div>
    </div>
  );
}
