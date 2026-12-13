/** Tiny class-name joiner. Server-safe (no "use client"). */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
