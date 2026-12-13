import { sql } from "drizzle-orm";
import { db } from "@/db";
import { JSON_MODE } from "@/lib/runtime";
import { jsonDb } from "@/lib/json-db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (JSON_MODE) {
    try {
      const stores = await jsonDb.stores();
      return Response.json({ ok: true, driver: "json", stores: stores.length });
    } catch {
      return Response.json({ ok: false, driver: "json" }, { status: 500 });
    }
  }
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, driver: "postgres" });
  } catch {
    return Response.json({ ok: false, driver: "postgres" }, { status: 500 });
  }
}
