import type {
  categories,
  orderItems,
  orders,
  products,
  promoCodes,
  reviews,
  stores,
} from "@/db/schema";
import type { PriceTier } from "./pricing";

export type Store = typeof stores.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type PromoCode = typeof promoCodes.$inferSelect;

/** A product as presented to shoppers: category joined + computed price tiers. */
export type ProductWithCategory = Product & { category: Category; tiers: PriceTier[] };

/** The minimum a store needs to scope queries and price products. */
export type StoreRef = Pick<Store, "id" | "priceMode"> & { slug?: string };
