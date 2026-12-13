import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Stores an uploaded image under uploads/{storeId}/ (outside public/, because
 * Next.js only serves files that were in public/ at build time) and returns
 * its URL, served by src/app/uploads/[...path]/route.ts.
 * Swap this single function for an S3 / R2 client when deploying at scale.
 */
export async function saveUpload(storeId: number, file: File): Promise<string> {
  const extension = TYPES[file.type];
  if (!extension) throw new Error("UNSUPPORTED_TYPE");
  if (file.size > MAX_BYTES) throw new Error("TOO_LARGE");

  const directory = path.join(process.cwd(), "uploads", String(storeId));
  await mkdir(directory, { recursive: true });
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}.${extension}`;
  await writeFile(path.join(directory, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${storeId}/${name}`;
}

export function readFile(formData: FormData, field: string): File | null {
  const value = formData.get(field);
  return value instanceof File && value.size > 0 ? value : null;
}
