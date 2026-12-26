import { Suspense } from "react";
import Link from "next/link";
import { countValue } from "@/engine/access";
import { countLabel } from "@/engine/text";
import type { BoxConfig, Collection, VocabularyEntry } from "@/engine/types";
import { CatalogBrowser } from "./browser";
import { CatalogFallback } from "./fallback";

export function CollectionIndex({
  box,
  items,
  collection,
}: {
  box: BoxConfig;
  items: readonly object[];
  collection: Collection;
}) {
  const entries = box.vocabularies[collection.vocabulary] ?? [];
  return (
    <div>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
        {collection.label}
      </h1>
      <p className="mt-3 max-w-[65ch] text-base tabular-nums text-muted">
        {entries.length.toLocaleString("en")} {collection.label.toLowerCase()} in {box.site.shortName}.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {entries.map((entry) => {
          const count = countValue(items, collection.field, entry.id);
          return (
            <li key={entry.id}>
              <Link
                href={`${collection.path}/${entry.id}`}
                className="block h-full rounded-xl border border-line bg-elev p-4 no-underline transition-colors duration-150 hover:border-accent"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-ink">{entry.label}</h2>
                  <span className="shrink-0 text-sm tabular-nums text-muted">
                    {countLabel(count, box.item.noun)}
                  </span>
                </span>
                {entry.description ? (
                  <span className="mt-2 block text-sm leading-snug text-muted line-clamp-3">
                    {entry.description}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function CollectionPage({
  box,
  items = [],
  collection,
  entry,
}: {
  box: BoxConfig;
  items?: readonly object[];
  collection: Collection;
  entry: VocabularyEntry;
}) {
  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <nav aria-label="Breadcrumb" className="breadcrumbs text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <li>
              <Link
                href="/"
                className="inline-flex min-h-7 items-center underline-offset-4 transition-colors duration-150 hover:text-accent hover:underline"
              >
                All {box.item.noun.other}
              </Link>
            </li>
            <li>
              <Link
                href={collection.path}
                className="inline-flex min-h-7 items-center underline-offset-4 transition-colors duration-150 hover:text-accent hover:underline"
              >
                {collection.label}
              </Link>
            </li>
            <li aria-current="page" className="font-medium text-ink">
              {entry.label}
            </li>
          </ol>
        </nav>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink">
          {entry.label}
        </h1>
        {entry.description ? (
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-muted">
            {entry.description}
          </p>
        ) : null}
      </header>
      <Suspense
        fallback={
          <CatalogFallback
            box={box}
            items={items}
            locked={{ field: collection.field, value: entry.id }}
          />
        }
      >
        <CatalogBrowser
          box={box}
          lockedField={collection.field}
          lockedValue={entry.id}
        />
      </Suspense>
    </div>
  );
}
