import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ROOT = path.join(process.cwd(), "uploads");
const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};
const SAFE_SEGMENT = /^[a-zA-Z0-9._-]+$/;

/** Serves merchant uploads stored by src/lib/upload.ts: /uploads/{storeId}/{file} */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ folder: string; file: string }> },
) {
  const { folder, file: name } = await params;
  const notFound = () => new NextResponse("Not found", { status: 404 });

  // Only images, no path traversal, nothing outside uploads/.
  if (!SAFE_SEGMENT.test(folder) || !SAFE_SEGMENT.test(name)) return notFound();
  const file = path.join(ROOT, folder, name);
  if (!file.startsWith(ROOT + path.sep)) return notFound();

  const contentType = TYPES[path.extname(file).toLowerCase()];
  if (!contentType) return notFound();

  try {
    const data = await readFile(file);
    return new NextResponse(data, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return notFound();
  }
}
