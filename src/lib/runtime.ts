/** Runtime data driver. PostgreSQL stays the default when configured. */
export const JSON_MODE =
  process.env.DATA_DRIVER === "json" || !process.env.DATABASE_URL;

/**
 * Frontend preview mode: active when running on local JSON without PostgreSQL
 * so storefront and admin panels can be previewed without passwords unless
 * REQUIRE_ADMIN_AUTH=true is explicitly set.
 */
export const PREVIEW_MODE =
  JSON_MODE && process.env.REQUIRE_ADMIN_AUTH !== "true";

export function usePostgres(): boolean {
  return !JSON_MODE;
}

export const CONTACT_NUMBER = "777627595";
export const CONTACT_WHATSAPP = `967${CONTACT_NUMBER}`;
