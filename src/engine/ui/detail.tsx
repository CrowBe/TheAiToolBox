import Link from "next/link";
import { markFrom, readValues, vocabularyLabel } from "@/engine/access";
import { labelHref } from "@/engine/query";
import { siteHostname } from "@/engine/text";
import type { BoxConfig } from "@/engine/types";
import { fieldFlags } from "./card";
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

export function DetailView({ box, item }: { box: BoxConfig; item: object }) {
  const title = readValues(item, box.detail.titleField)[0] ?? "Untitled";
  const subtitle = readValues(item, box.detail.subtitleField)[0] ?? "";
  const body = readValues(item, box.detail.bodyField)[0] ?? "";
  const link = readValues(item, box.detail.linkField)[0] ?? "";
  const slug = readValues(item, box.item.slugField)[0] ?? "";
  const mark = markFrom(box.detail.mark, item);
  const flags = fieldFlags(box, item);
  const paragraphs = body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <article className="max-w-3xl">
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
          {box.collections.flatMap((collection) => {
            const values = readValues(item, collection.field);
            if (values.length !== 1) return [];
            const value = values[0] ?? "";
            return [
              <li key={collection.path}>
                <Link
                  href={`${collection.path}/${encodeURIComponent(value)}`}
                  className="inline-flex min-h-7 items-center underline-offset-4 transition-colors duration-150 hover:text-accent hover:underline"
                >
                  {vocabularyLabel(box, collection.vocabulary, value)}
                </Link>
              </li>,
            ];
          })}
          <li aria-current="page" className="font-medium text-ink">
            {title}
          </li>
        </ol>
      </nav>
      <header className="mt-4 flex items-start gap-4">
        <ItemMark
          name={mark.name || title}
          url={mark.url}
          color={mark.color}
          icon={readMarkIcon(mark)}
          size="lg"
        />
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">{title}</h1>
          {subtitle ? (
            <p className="mt-2 max-w-[65ch] text-base leading-relaxed text-muted">{subtitle}</p>
          ) : null}
          {flags.length > 0 ? (
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              {flags.map((flag) => (
                <span key={flag.key} className="text-sm font-medium text-danger">
                  {flag.label}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </header>
      {link || slug ? (
        <p className="mt-6 flex flex-wrap items-center gap-3">
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink no-underline transition-opacity duration-150 hover:opacity-90"
            >
              {box.detail.linkLabel}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          <SaveToggle slug={slug} title={title} />
          {link ? <span className="text-sm text-muted">{siteHostname(link)}</span> : null}
        </p>
      ) : null}
      <div className="mt-8 max-w-[65ch] space-y-4 text-base leading-relaxed text-ink">
        {paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 48)}>{paragraph}</p>
        ))}
      </div>
      <dl className="mt-10 space-y-4 border-t border-line pt-6">
        {box.detail.meta.map((meta) => (
          <div key={meta.field} className="grid gap-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <dt className="text-sm font-semibold text-ink">{meta.label}</dt>
            <dd className="text-sm leading-relaxed tabular-nums text-muted">
              {readValues(item, meta.field)[0] ?? "Not listed"}
            </dd>
          </div>
        ))}
        {box.labels.map((label) => {
          const values = readValues(item, label.field);
          if (values.length === 0) return null;
          return (
            <div key={label.field} className="grid gap-1 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="text-sm font-semibold text-ink">{label.label}</dt>
              <dd className="flex flex-wrap gap-1.5">
                {values.map((value) => (
                  <Link
                    key={value}
                    href={labelHref(box, label.field, value)}
                    className="inline-flex min-h-8 items-center rounded-md border border-control-border/60 bg-chip px-3 text-sm font-medium text-ink no-underline transition-colors duration-150 hover:border-accent hover:bg-accent hover:text-accent-ink"
                  >
                    {vocabularyLabel(box, label.vocabulary, value)}
                  </Link>
                ))}
              </dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}
