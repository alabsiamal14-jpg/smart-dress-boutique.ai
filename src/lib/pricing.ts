// Shared (client + server) pricing and cart math. Pure functions only.

export type PriceTier = { minQty: number; maxQty: number | null; price: number };
export type ProductOption = { name: string; values: string[] };
export type ProductSpec = { label: string; value: string };
export type PriceMode = "retail" | "wholesale" | "both";

export type PricingProduct = {
  price: number;
  wholesalePrice: number | null;
  wholesaleMinQty: number;
  bulkPrice: number | null;
  bulkMinQty: number;
};

export const DEFAULT_SHIPPING = { threshold: 500, fee: 35 };

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Builds the quantity tiers shown to shoppers from the merchant's pricing
 * fields and the store's pricing mode.
 *  - retail:    a single price
 *  - wholesale: wholesale price first (bulk tier if set)
 *  - both:      retail for 1..N-1, wholesale from N, bulk from M
 */
export function tiersFor(product: PricingProduct, mode: PriceMode): PriceTier[] {
  const wholesale = product.wholesalePrice && product.wholesalePrice > 0 ? product.wholesalePrice : null;
  if (!wholesale || mode === "retail") return [{ minQty: 1, maxQty: null, price: product.price }];

  const wholesaleMin = Math.max(2, product.wholesaleMinQty || 10);
  const bulk = product.bulkPrice && product.bulkPrice > 0 ? product.bulkPrice : null;
  const bulkMin = Math.max(wholesaleMin + 1, product.bulkMinQty || 50);

  if (mode === "wholesale") {
    return bulk
      ? [
          { minQty: wholesaleMin, maxQty: bulkMin - 1, price: wholesale },
          { minQty: bulkMin, maxQty: null, price: bulk },
        ]
      : [{ minQty: wholesaleMin, maxQty: null, price: wholesale }];
  }

  const tiers: PriceTier[] = [
    { minQty: 1, maxQty: wholesaleMin - 1, price: product.price },
    { minQty: wholesaleMin, maxQty: bulk ? bulkMin - 1 : null, price: wholesale },
  ];
  if (bulk) tiers.push({ minQty: bulkMin, maxQty: null, price: bulk });
  return tiers;
}

/** Minimum order quantity, raised to the first wholesale tier in wholesale-only stores. */
export function orderMinimum(moq: number, tiers: PriceTier[], mode: PriceMode): number {
  return mode === "wholesale" ? Math.max(moq, tiers[0]?.minQty ?? 1) : Math.max(1, moq);
}

export function getActiveTier(tiers: PriceTier[], qty: number): PriceTier {
  let active = tiers[0];
  for (const tier of tiers) {
    if (qty >= tier.minQty) active = tier;
  }
  return active ?? { minQty: 1, maxQty: null, price: 0 };
}

export function getNextTier(tiers: PriceTier[], qty: number): PriceTier | null {
  return tiers.find((tier) => tier.minQty > qty) ?? null;
}

export function getLowestTier(tiers: PriceTier[]): PriceTier {
  return tiers.reduce((lowest, tier) => (tier.price < lowest.price ? tier : lowest), tiers[0]);
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

export type CartItem = {
  key: string;
  productId: number;
  slug: string;
  name: string;
  image: string;
  brand: string;
  basePrice: number;
  tiers: PriceTier[];
  moq: number;
  stock: number;
  options: Record<string, string>;
  quantity: number;
};

export type CartLine = CartItem & {
  unitPrice: number;
  lineTotal: number;
  lineSavings: number;
  productQty: number;
  nextTier: PriceTier | null;
  unitsToNextTier: number;
};

export function makeItemKey(productId: number, options: Record<string, string> = {}): string {
  const suffix = Object.entries(options)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}:${value}`)
    .join("|");
  return suffix ? `${productId}::${suffix}` : String(productId);
}

/**
 * Wholesale rule: the unit price depends on the TOTAL quantity of the same
 * product in the cart (across colours / sizes).
 */
export function computeCart(
  items: CartItem[],
  shipping: { threshold: number; fee: number } = DEFAULT_SHIPPING,
) {
  const perProduct = new Map<number, number>();
  for (const item of items) {
    perProduct.set(item.productId, (perProduct.get(item.productId) ?? 0) + item.quantity);
  }

  const lines: CartLine[] = items.map((item) => {
    const productQty = perProduct.get(item.productId) ?? item.quantity;
    const unitPrice = getActiveTier(item.tiers, productQty).price;
    const nextTier = getNextTier(item.tiers, productQty);
    return {
      ...item,
      unitPrice,
      lineTotal: round2(unitPrice * item.quantity),
      lineSavings: round2(Math.max(0, item.basePrice - unitPrice) * item.quantity),
      productQty,
      nextTier,
      unitsToNextTier: nextTier ? nextTier.minQty - productQty : 0,
    };
  });

  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = round2(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const savings = round2(lines.reduce((sum, line) => sum + line.lineSavings, 0));
  const shippingFee = subtotal === 0 || subtotal >= shipping.threshold ? 0 : shipping.fee;

  return {
    lines,
    itemCount,
    subtotal,
    savings,
    shipping: shippingFee,
    total: round2(subtotal + shippingFee),
    amountToFreeShipping: Math.max(0, shipping.threshold - subtotal),
    freeShippingThreshold: shipping.threshold,
  };
}
