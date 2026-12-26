"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CommandItem, CommandList } from "@ui-sdk/react/command";
import { itemHref, markFrom, readValues } from "@/engine/access";
import type { BoxConfig } from "@/engine/types";
import { cardMeta, fieldFlags } from "./card";
import { ItemMark } from "./mark";
import { SaveToggle } from "./session";
import { useVirtualRows } from "./virtual";

const rowEstimate = 112;

function readMarkIcon(mark: {
  name: string;
  url: string;
  color?: string;
  icon?: string;
}): string | undefined {
  return mark.icon;
}

export type CatalogCommand = {
  value: string;
  label: string;
  href: string;
  subtitle: string;
  meta: { key: string; label: string }[];
  flags: { key: string; label: string }[];
  mark: { name: string; url: string; color?: string; icon?: string };
};

export function toCatalogCommand(box: BoxConfig, item: object): CatalogCommand {
  const title = readValues(item, box.card.titleField)[0] ?? "Untitled";
  const mark = markFrom(box.card.mark, item);
  return {
    value: readValues(item, box.item.slugField)[0] ?? title,
    label: title,
    href: itemHref(box, item),
    subtitle: readValues(item, box.card.subtitleField)[0] ?? "",
    meta: cardMeta(box, item),
    flags: fieldFlags(box, item),
    mark: {
      name: mark.name || title,
      url: mark.url,
      color: mark.color,
      icon: readMarkIcon(mark),
    },
  };
}

export function CommandResults({
  commands,
  maxHeight,
  scrollToRef,
}: {
  commands: readonly CatalogCommand[];
  maxHeight: string;
  scrollToRef: { current: ((index: number) => void) | null };
}) {
  return <VirtualCommandRows ordered={commands} maxHeight={maxHeight} scrollToRef={scrollToRef} />;
}

function VirtualCommandRows({
  ordered,
  maxHeight,
  scrollToRef,
}: {
  ordered: readonly CatalogCommand[];
  maxHeight: string;
  scrollToRef: { current: ((index: number) => void) | null };
}) {
  const keys = ordered.map((command) => command.value);
  const labelAt = (index: number) => ordered[index]?.label ?? "";
  const { rows, size, setScroller, measure, scrollToIndex } = useVirtualRows(
    keys,
    rowEstimate,
    labelAt,
  );
  const cleanups = useRef(new Map<number, () => void>());

  useEffect(() => {
    scrollToRef.current = scrollToIndex;
    return () => {
      scrollToRef.current = null;
    };
  }, [scrollToRef, scrollToIndex]);

  if (ordered.length === 0) return null;
  const total = Math.max(size, ordered.length * rowEstimate);

  return (
    <div
      ref={setScroller}
      className="overflow-auto overscroll-contain"
      style={{ height: `min(${maxHeight}, ${total}px)` }}
    >
      <div className="relative w-full" style={{ height: total }}>
        <CommandList className="absolute inset-0">
          {rows.map((row) => {
            const command = ordered[row.index];
            if (!command) return null;
            return (
              <CommandItem
                key={row.key}
                value={command.value}
                label={command.label}
                index={row.index}
                className="absolute inset-x-0 border-b border-line pr-36 sm:pr-40"
                style={{ top: row.start }}
                render={<Link href={command.href} />}
                ref={(node) => {
                  cleanups.current.get(row.index)?.();
                  cleanups.current.delete(row.index);
                  if (node) cleanups.current.set(row.index, measure(row.index, node));
                }}
              >
                <ItemMark
                  name={command.mark.name}
                  url={command.mark.url}
                  color={command.mark.color}
                  icon={command.mark.icon}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold leading-snug text-ink">
                    {command.label}
                  </span>
                  {command.subtitle ? (
                    <span className="mt-0.5 block text-sm leading-snug text-muted line-clamp-2">
                      {command.subtitle}
                    </span>
                  ) : null}
                  {command.meta.length > 0 || command.flags.length > 0 ? (
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm tabular-nums text-muted">
                      {command.meta.map((entry, idx) => (
                        <span key={entry.key}>
                          {entry.label}
                          {idx < command.meta.length - 1 ? (
                            <span aria-hidden="true" className="ml-2 text-control-border">
                              ·
                            </span>
                          ) : null}
                        </span>
                      ))}
                      {command.flags.map((flag) => (
                        <span key={flag.key} className="font-medium text-danger">
                          {flag.label}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
              </CommandItem>
            );
          })}
        </CommandList>
        <div
          role="group"
          aria-label="Save actions"
          className="pointer-events-none absolute inset-0"
        >
          {rows.map((row) => {
            const command = ordered[row.index];
            if (!command) return null;
            return (
              <div
                key={row.key}
                className="pointer-events-auto absolute right-3"
                style={{ top: row.start + 12 }}
              >
                <SaveToggle slug={command.value} title={command.label} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
