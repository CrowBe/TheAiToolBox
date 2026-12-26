"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, CommandEmpty, CommandInput } from "@ui-sdk/react/command";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { applyCatalogFilters, emptyFilterState } from "@/engine/filter";
import type { BoxConfig } from "@/engine/types";
import { useCatalogItems } from "./catalog-context";
import { CloseIcon } from "./icons";
import { CommandResults, toCatalogCommand } from "./results";

export function CatalogPalette({ box, items: itemsProp }: { box: BoxConfig; items?: readonly object[] }) {
  const items = useCatalogItems(itemsProp);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const scrollToRef = useRef<((index: number) => void) | null>(null);
  const commands = useMemo(() => {
    const state = { ...emptyFilterState(box), q: query };
    return applyCatalogFilters(items, box, state).map((item) => toCatalogCommand(box, item));
  }, [box, items, query]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <DialogTrigger
        shortcut="mod+k"
        className="inline-flex min-h-9 items-center gap-2 rounded-md border border-control-border bg-elev px-3 py-1.5 text-sm font-medium text-ink transition-colors duration-150 hover:border-accent"
      >
        Search
        <DialogShortcut className="hidden text-sm text-muted sm:inline" />
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <div className="flex items-start justify-between gap-3">
          <div>
            <DialogTitle className="font-display text-xl font-semibold">
              Search {box.item.noun.other}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-muted">
              Jump to a {box.item.noun.one}. Filters on the page stay as they are.
            </DialogDescription>
          </div>
          <DialogClose
            aria-label="Close search"
            className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-md border border-control-border bg-elev text-ink transition-colors duration-150 hover:border-accent hover:bg-chip"
          >
            <CloseIcon />
          </DialogClose>
        </div>
        <Command
          items={commands}
          filter={false}
          query={query}
          onQueryChange={(next) => setQuery(next)}
          onValueChange={(_value, details) => {
            if (details.index >= 0) scrollToRef.current?.(details.index);
          }}
          onAction={(value) => {
            const href = commands.find((command) => command.value === value)?.href;
            if (!href) return;
            setOpen(false);
            setQuery("");
            router.push(href);
          }}
        >
          <CommandInput
            aria-label={`Search ${box.item.noun.other}`}
            placeholder={box.search.placeholder}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {commands.length === 0 ? (
            <CommandEmpty className="px-1 py-6 text-sm">No {box.item.noun.other} match.</CommandEmpty>
          ) : (
            <div className="mt-3 overflow-hidden rounded-lg border border-line bg-elev">
              <CommandResults commands={commands} maxHeight="20rem" scrollToRef={scrollToRef} />
            </div>
          )}
        </Command>
      </DialogContent>
    </Dialog>
  );
}
