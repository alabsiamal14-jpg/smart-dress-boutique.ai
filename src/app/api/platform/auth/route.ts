import type { NextRequest } from "next/server";
import {
  checkPlatformPassword,
  createPlatformSession,
  destroyPlatformSession,
  platformPasswordConfigured,
  setPlatformPassword,
} from "@/lib/auth";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

const MIN_PASSWORD_LENGTH = 8;

function back(request: NextRequest, query = "") {
  return redirectTo(request, `/platform${query}`, 303);
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const action = String(form.get("_action") ?? "login");

  if (action === "logout") {
    await destroyPlatformSession();
    return back(request);
  }

  // First-run setup: disabled in JSON/preview mode so public visitors cannot claim admin access.
  if (action === "setup") {
    if ((JSON_MODE && process.env.ALLOW_ADMIN_SETUP !== "true") || (await platformPasswordConfigured())) {
      return back(request, "?error=auth");
    }
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < MIN_PASSWORD_LENGTH) return back(request, "?error=short");
    if (password !== confirm) return back(request, "?error=mismatch");
    await setPlatformPassword(password);
    await createPlatformSession();
    return back(request, "?saved=1");
  }

  if (!(await checkPlatformPassword(String(form.get("password") ?? "")))) {
    return back(request, "?error=auth");
  }

  await createPlatformSession();
  return back(request);
}
