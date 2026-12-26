import Link from "next/link";
import type { BoxConfig } from "@/engine/types";

export function MissingView({ box }: { box: BoxConfig }) {
  return (
    <div className="mx-auto max-w-lg py-16">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">Page not found</h1>
      <p className="mt-3 text-base text-muted">That page is not in the catalog.</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-9 items-center font-medium text-accent underline underline-offset-4 transition-colors duration-150 hover:text-ink"
      >
        Back to {box.site.shortName}
      </Link>
    </div>
  );
}
