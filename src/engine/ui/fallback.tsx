import { applyCatalogFilters, emptyFilterState } from "@/engine/filter";
import { countLabel } from "@/engine/text";
import type { BoxConfig, LockedFilter } from "@/engine/types";
import { ItemGrid } from "./card";

export function CatalogFallback({
  box,
  items,
  locked,
}: {
  box: BoxConfig;
  items: readonly object[];
  locked?: LockedFilter;
}) {
  const results = applyCatalogFilters(items, box, emptyFilterState(box), locked);
  return (
    <search aria-label={`Search ${box.item.noun.other}`}>
      <label className="mb-2 block text-sm font-semibold text-ink" htmlFor="catalog-search-fallback">
        Search
      </label>
      <input
        id="catalog-search-fallback"
        type="search"
        disabled
        placeholder={box.search.placeholder}
        className="w-full rounded-lg border border-control-border bg-elev px-4 py-3 text-base"
      />
      <p className="mt-3 text-sm tabular-nums text-muted">
        {countLabel(results.length, box.item.noun)}
      </p>
      <div className="mt-4">
        <ItemGrid box={box} items={results} />
      </div>
    </search>
  );
}
