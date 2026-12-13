import { isLocalAdmin } from "@/lib/local-admin-auth";
import { assistantByRole, askAssistant } from "@/lib/assistants";
import { getAdminLocale } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isLocalAdmin())) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { role?: string; message?: string };
    const role = assistantByRole(body.role ?? "");
    if (!role) return Response.json({ error: "UNKNOWN_ROLE" }, { status: 400 });
    const message = String(body.message ?? "").slice(0, 2000);
    if (!message.trim()) return Response.json({ error: "EMPTY" }, { status: 400 });
    const answer = await askAssistant(role.id, message, await getAdminLocale());
    return Response.json(answer);
  } catch (error) {
    console.error("assistant failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
