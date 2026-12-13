import { NextResponse, type NextRequest } from "next/server";
import { hasLocalAdminSession } from "@/lib/local-admin-auth";
import { saveUpload } from "@/lib/upload";
import { LOCAL_ID_START } from "@/lib/local-products";

export const dynamic = "force-dynamic";

/** Multi-image upload for the standalone /admin panel. Files stay on disk. */
export async function POST(request: NextRequest) {
  if (!(await hasLocalAdminSession())) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    const form = await request.formData();
    const urls: string[] = [];

    for (const value of form.getAll("files")) {
      if (!(value instanceof File) || value.size === 0) continue;
  try {
        // Dedicated bucket, separate from merchant uploads.
        urls.push(await saveUpload(LOCAL_ID_START, value));
      } catch {
        // unsupported type or oversized file: skip it
      }
    }

    if (urls.length === 0) {
      return Response.json({ error: "NO_VALID_FILES" }, { status: 400 });
    }
    return Response.json({ urls });
  } catch (error) {
    console.error("POST /api/admin/local/uploads failed", error);
    return Response.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
