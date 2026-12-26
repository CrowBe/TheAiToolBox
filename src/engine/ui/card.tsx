import Link from "next/link";
import { itemHref, markFrom, readValues, vocabularyLabel } from "@/engine/access";
import type { BoxConfig } from "@/engine/types";
import { ItemMark } from "./mark";
import { SaveToggle } from "./session";

function readMarkIcon(mark: {
  name: string;
  url: string;
  color?: string;
  icon?: string;
}): string | undefined {
  return mark.icon;
}

export function fieldFlags(config: BoxConfig, item: object): { key: string; label: string }[] {
  const flags: { key: string; label: string }[] = [];
  for (const flag of config.flags ?? []) {
    if (!readValues(item, flag.field).includes(flag.value)) continue;
    flags.push({ key: `${flag.field}:${flag.value}`, label: flag.label });
  }
  return flags;
}

export function cardMeta(config: BoxConfig, item: object): { key: string; label: string }[] {
  const meta: { key: string; label: string }[] = [];
  for (const label of config.labels) {
    if (!label.showOnCard) continue;
    const values = readValues(item, label.field).slice(0, label.cardLimit ?? 1);
    for (const value of values) {
      meta.push({
        key: `${label.field}:${value}`,
        label: vocabularyLabel(config, label.vocabulary, value),
      });
    }
  }
  return meta;
}

export function cardBadges(config: BoxConfig, item: object): { key: string; label: string }[] {
  return [...cardMeta(config, item), ...fieldFlags(config, item)];
}

export function ItemCard({ box, item }: { box: BoxConfig; item: object }) {
  const title = readValues(item, box.card.titleField)[0] ?? "Untitled";
  const subtitle = readValues(item, box.card.subtitleField)[0] ?? "";
  const slug = readValues(item, box.item.slugField)[0] ?? "";
  const mark = markFrom(box.card.mark, item);
  const meta = cardMeta(box, item);
  const flags = fieldFlags(box, item);

  return (
    <li className="h-full">
      <article className="flex h-full flex-col rounded-xl border border-line bg-elev p-4 transition-colors duration-150 hover:border-accent">
        <div className="flex items-start justify-between gap-3">
          <Link href={itemHref(box, item)} className="flex min-w-0 flex-1 items-start gap-3 no-underline">
            <ItemMark
              name={mark.name || title}
              url={mark.url}
              color={mark.color}
              icon={readMarkIcon(mark)}
            />
            <span className="min-w-0">
              <h2 className="font-display text-lg font-semibold leading-snug text-ink">{title}</h2>
              <span className="mt-1 block text-sm leading-snug text-muted line-clamp-3">{subtitle}</span>
            </span>
          </Link>
          <SaveToggle slug={slug} title={title} />
        </div>
        {meta.length > 0 || flags.length > 0 ? (
          <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm tabular-nums text-muted">
            {meta.map((entry, idx) => (
              <span key={entry.key}>
                {entry.label}
                {idx < meta.length - 1 ? (
                  <span aria-hidden="true" className="ml-2 text-control-border">
                    ·
                  </span>
                ) : null}
              </span>
            ))}
            {flags.map((flag) => (
              <span key={flag.key} className="font-medium text-danger">
                {flag.label}
              </span>
            ))}
          </p>
        ) : null}
      </article>
    </li>
  );
}

export function ItemGrid({ box, items }: { box: BoxConfig; items: readonly object[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <ItemCard key={itemHref(box, item)} box={box} item={item} />
      ))}
    </ul>
  );
}
