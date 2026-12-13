"use client";

import { Package, Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";

export { cn };

type ProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
};

/** Plain <img> with a graceful fallback so a broken URL never leaves a blank box. */
export function ProductImage({ src, alt, className, priority }: ProductImageProps) {
  // Track the URL that failed rather than a boolean, so a new src resets itself.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-sand-100 via-sand-50 to-brand-100 text-brand-700/35",
          className,
        )}
        aria-label={alt}
      >
        <Package className="h-1/3 w-1/3" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}

export function Stars({ rating, className }: { rating: number; className?: string }) {
  const rounded = Math.round(rating);
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`التقييم ${rating} من 5`}
    >
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          className={cn(
            "h-3.5 w-3.5",
            index <= rounded ? "fill-gold-400 text-gold-400" : "fill-sand-200 text-sand-200",
          )}
        />
      ))}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "start",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "start" | "center";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && (
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-200/70">
          {eyebrow}
        </span>
      )}
      <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {title}
      </h2>
      {description && <p className="mt-2 text-sm leading-relaxed text-ink-soft sm:text-base">{description}</p>}
    </div>
  );
}
