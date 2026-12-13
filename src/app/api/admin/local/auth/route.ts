import type { NextRequest } from "next/server";
import {
  checkLocalAdminPassword,
  createLocalAdminSession,
  destroyLocalAdminSession,
  localAdminConfigured,
  setLocalAdminPassword,
} from "@/lib/local-admin-auth";
import { redirectTo } from "@/lib/redirect";
import { JSON_MODE } from "@/lib/runtime";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const action = String(form.get("_action") ?? "login");
  const back = (query = "") => redirectTo(request, `/admin/login${query}`, 303);

  if (action === "logout") {
    await destroyLocalAdminSession();
    return redirectTo(request, "/admin/login", 303);
  }

  const password = String(form.get("password") ?? "");
  if (password.length < 10) return back("?error=short");

  if (!(await localAdminConfigured())) {
    if (JSON_MODE && process.env.ALLOW_ADMIN_SETUP !== "true") return back("?error=invalid");
    if (password !== String(form.get("confirm") ?? "")) return back("?error=mismatch");
    await setLocalAdminPassword(password);
    await createLocalAdminSession();
    return redirectTo(request, "/admin", 303);
  }

  if (!(await checkLocalAdminPassword(password))) return back("?error=invalid");
  await createLocalAdminSession();
  return redirectTo(request, "/admin", 303);
}
