import { aiAvailable, suggestProduct } from "@/lib/local-ai";
import { isLocalAdmin } from "@/lib/local-admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isLocalAdmin())) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  return Response.json({ available: aiAvailable() });
}

/** Explicit, user-triggered assistance only. */
export async function POST(request: Request) {
  if (!(await isLocalAdmin())) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const suggestion = await suggestProduct({
      name: typeof body.name === "string" ? body.name : "",
      description: typeof body.description === "string" ? body.description : "",
      category: typeof body.category === "string" ? body.category : "",
      occasion: typeof body.occasion === "string" ? body.occasion : "",
      color: typeof body.color === "string" ? body.color : "",
    });
    return Response.json(suggestion);
  } catch (error) {
    console.error("POST /api/admin/local/ai failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
