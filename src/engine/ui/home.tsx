import { Suspense } from "react";
import Link from "next/link";
import { countValue } from "@/engine/access";
import { countLabel } from "@/engine/text";
import type { BoxConfig } from "@/engine/types";
import { CatalogBrowser } from "./browser";
import { CatalogFallback } from "./fallback";

export function CatalogHome({ box, items = [] }: { box: BoxConfig; items?: readonly object[] }) {
  const featuredCollection = box.collections[0];
  const featured = featuredCollection
    ? (box.vocabularies[featuredCollection.vocabulary] ?? [])
        .filter((entry) => entry.featured)
        .slice(0, 8)
    : [];

  return (
    <div className="space-y-8">
      <section className="max-w-3xl">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
          {box.site.name}
        </h1>
        <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-muted">
          {box.site.description}
        </p>
        <p className="mt-3 text-sm tabular-nums text-muted">
          {countLabel(items.length, box.item.noun)}
          {box.collections.map((collection) => {
            const total = box.vocabularies[collection.vocabulary]?.length ?? 0;
            return (
              <span key={collection.path}>
                {" "}
                <span aria-hidden="true" className="text-control-border">·</span>{" "}
                {total.toLocaleString("en")} {collection.label.toLowerCase()}
              </span>
            );
          })}
        </p>
        {featuredCollection && featured.length > 0 ? (
          <ul className="mt-5 flex flex-wrap gap-2">
            {featured.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={`${featuredCollection.path}/${entry.id}`}
                  className="inline-flex min-h-9 items-center gap-2 rounded-md border border-control-border bg-elev px-3 py-1 text-sm font-medium text-ink no-underline transition-colors duration-150 hover:border-accent hover:bg-chip"
                >
                  {entry.label}
                  <span className="tabular-nums text-muted">
                    {countValue(items, featuredCollection.field, entry.id)}
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={featuredCollection.path}
                className="inline-flex min-h-9 items-center px-2.5 py-1 text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                All {featuredCollection.label.toLowerCase()}
              </Link>
            </li>
          </ul>
        ) : null}
      </section>
      <Suspense fallback={<CatalogFallback box={box} items={items} />}>
        <CatalogBrowser box={box} />
      </Suspense>
    </div>
  );
}
