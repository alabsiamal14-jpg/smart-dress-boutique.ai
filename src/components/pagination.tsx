import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function Pagination({
  page,
  pageCount,
  basePath,
  query,
}: {
  page: number;
  pageCount: number;
  basePath: string;
  query: string;
}) {
  if (pageCount <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(target));
    return `${basePath}?${params.toString()}`;
  };

  const pages: (number | "gap")[] = [];
  for (let index = 1; index <= pageCount; index++) {
    if (index === 1 || index === pageCount || Math.abs(index - page) <= 1) {
      pages.push(index);
    } else if (pages[pages.length - 1] !== "gap") {
      pages.push("gap");
    }
  }

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="التنقل بين الصفحات">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink ring-1 ring-sand-200 transition hover:bg-sand-100"
          aria-label="الصفحة السابقة"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}

      {pages.map((entry, index) =>
        entry === "gap" ? (
          <span key={`gap-${index}`} className="px-2 text-sm text-ink-soft">
            …
          </span>
        ) : (
          <Link
            key={entry}
            href={href(entry)}
            className={cn(
              "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold transition",
              entry === page
                ? "bg-brand-700 text-white shadow-soft"
                : "bg-white text-ink ring-1 ring-sand-200 hover:bg-sand-100",
            )}
          >
            {entry}
          </Link>
        ),
      )}

      {page < pageCount && (
        <Link
          href={href(page + 1)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink ring-1 ring-sand-200 transition hover:bg-sand-100"
          aria-label="الصفحة التالية"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
      )}
    </nav>
  );
}
