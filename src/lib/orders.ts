import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { orderItems, orders } from "@/db/schema";
import type { DictKey } from "./i18n";
import type { Order, OrderItem } from "./types";
import { JSON_MODE } from "./runtime";
import { jsonDb } from "./json-db";

export const ORDER_STATUSES = ["confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_STEPS: OrderStatus[] = ["confirmed", "processing", "shipped", "delivered"];

export function statusKey(status: string): DictKey {
  switch (status) {
    case "processing":
      return "statusProcessing";
    case "shipped":
      return "statusShipped";
    case "delivered":
      return "statusDelivered";
    case "cancelled":
      return "statusCancelled";
    default:
      return "statusConfirmed";
  }
}

export function paymentKey(method: string): DictKey {
  switch (method) {
    case "card":
      return "payCard";
    case "applepay":
      return "payApple";
    case "cod":
      return "payCod";
    case "bank":
      return "payBank";
    default:
      return "payMada";
  }
}

export async function getOrderByNumber(
  storeId: number,
  orderNumber: string,
): Promise<{ order: Order; items: OrderItem[] } | null> {
  if (JSON_MODE) {
    const order = await jsonDb.order(storeId, orderNumber.trim().toUpperCase());
    if (!order || !order.id) return null;
    const items = await jsonDb.orderItems(Number(order.id));
    return { order: order as unknown as Order, items: items as unknown as OrderItem[] };
  }
  await ensureDatabaseReady();
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.storeId, storeId), eq(orders.orderNumber, orderNumber.trim().toUpperCase())))
    .limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, order.id)));
  return { order, items };
}

export async function getAdminOrders(storeId: number, status?: string): Promise<Order[]> {
  if (JSON_MODE) return (await jsonDb.orders(storeId)) as unknown as Order[];
  await ensureDatabaseReady();
  const conditions = [eq(orders.storeId, storeId)];
  if (status && (ORDER_STATUSES as readonly string[]).includes(status)) {
    conditions.push(eq(orders.status, status));
  }
  return db
    .select()
    .from(orders)
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(200);
}

export async function getAdminOrder(
  storeId: number,
  orderId: number,
): Promise<{ order: Order; items: OrderItem[] } | null> {
  if (JSON_MODE) {
    const order = (await jsonDb.orders(storeId)).find((entry) => entry.id === orderId);
    if (!order) return null;
    const items = await jsonDb.orderItems(orderId);
    return { order: order as unknown as Order, items: items as unknown as OrderItem[] };
  }
  await ensureDatabaseReady();
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.storeId, storeId), eq(orders.id, orderId)))
    .limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(and(eq(orderItems.storeId, storeId), eq(orderItems.orderId, order.id)));
  return { order, items };
}

